import fs from "fs";
import path from "path";
import { createRequire } from "module";

/**
 * Bill scanning (spec 036) reads photos with tesseract.js entirely on the
 * device: its worker, its WebAssembly core and the language data are shipped
 * with the app under `ocr/`, never fetched from a CDN. They are only
 * downloaded by the app when a scan starts.
 *
 * Only the LSTM cores are shipped: the compact "best_int" language data needs
 * nothing else.
 */
export const OCR_LANGUAGES = ["eng", "nld", "spa", "deu", "chi_sim", "chi_tra"];

const require = createRequire(import.meta.url);

/** `[served name, absolute source path]` for every OCR file. */
export function ocrAssetFiles() {
  const tesseractDir = path.dirname(require.resolve("tesseract.js/package.json"));
  const coreDir = path.dirname(
    createRequire(path.join(tesseractDir, "package.json")).resolve(
      "tesseract.js-core/package.json",
    ),
  );
  const files = [["worker.min.js", path.join(tesseractDir, "dist", "worker.min.js")]];
  for (const name of fs.readdirSync(coreDir)) {
    if (/-lstm\.wasm\.js$/.test(name)) {
      files.push([`core/${name}`, path.join(coreDir, name)]);
    }
  }
  for (const lang of OCR_LANGUAGES) {
    const dir = path.dirname(require.resolve(`@tesseract.js-data/${lang}/package.json`));
    files.push([
      `lang/${lang}.traineddata.gz`,
      path.join(dir, "4.0.0_best_int", `${lang}.traineddata.gz`),
    ]);
  }
  return files;
}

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
        res.setHeader(
          "Content-Type",
          source.endsWith(".js") ? "text/javascript" : "application/gzip",
        );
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
