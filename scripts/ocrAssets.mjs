import crypto from "crypto";
import fs from "fs";
import path from "path";
import { createRequire } from "module";

/**
 * Bill scanning (spec 036) reads photos entirely on the device with two small
 * PP-OCRv6 models (PaddleOCR, Apache-2.0) run by ONNX Runtime's WebAssembly.
 * The models are shipped with the app under `ocr/`, never fetched from a CDN,
 * and only loaded when a scan starts. (Vite adds the WebAssembly file itself.)
 *
 * The npm packages holding the models are not PaddlePaddle's own, so each
 * model must be byte for byte the file PaddlePaddle publishes
 * (huggingface.co/PaddlePaddle/PP-OCRv6_tiny_det_onnx and
 * .../PP-OCRv6_small_rec_onnx, `inference.onnx`): a different one stops the
 * build. The letters follow the reading model's `inference.yml`.
 */
const require = createRequire(import.meta.url);

const MODELS = [
  {
    // Finds the lines of print. The tiny one finds as many as the small one.
    name: "find.onnx",
    source: "@img-text-selection/model-ppocrv6-tiny",
    file: "det.onnx",
    sha256: "193bab7a04fca699a6c82e6abb5b81bdb28177f0abd4062552b04908dafb19f8",
  },
  {
    // Reads a line. The small one misreads far fewer figures than the tiny one.
    name: "read.onnx",
    source: "@img-text-selection/model-ppocrv6-small",
    file: "rec.onnx",
    sha256: "5435fd747c9e0efe15a96d0b378d5bd157e9492ed8fd80edf08f30d02fa24634",
  },
  {
    name: "letters.json",
    source: "@img-text-selection/model-ppocrv6-small",
    file: "dictionary.json",
    sha256: "d0f188dc99b79444bb4f11747e76197ce43a54e332cf10c0cb6da32415361dae",
  },
];

/** `[served name, absolute source path]` for every OCR file. */
export function ocrAssetFiles() {
  return MODELS.map(({ name, source, file, sha256 }) => {
    const found = path.join(path.dirname(require.resolve(source)), file);
    const actual = crypto
      .createHash("sha256")
      .update(fs.readFileSync(found))
      .digest("hex");
    if (actual !== sha256) {
      throw new Error(
        `${source}/${file} is not the file this app was tested with (${actual}).`,
      );
    }
    return [name, found];
  });
}

const contentType = (source) =>
  source.endsWith(".json") ? "application/json" : "application/octet-stream";

/** Vite plugin: serves the files under `ocr/` in dev and writes them into the build. */
export function ocrAssetsPlugin() {
  const files = ocrAssetFiles();
  const byName = new Map(files);
  return {
    name: "ocr-assets",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const match = req.url?.match(/\/ocr\/([\w./-]+)$/);
        const source = match && byName.get(match[1]);
        if (!source) return next();
        res.setHeader("Content-Type", contentType(source));
        fs.createReadStream(source).pipe(res);
      });
    },
    generateBundle() {
      for (const [name, source] of files) {
        this.emitFile({
          type: "asset",
          fileName: `ocr/${name}`,
          source: fs.readFileSync(source),
        });
      }
    },
  };
}
