import * as ort from "onnxruntime-web/wasm";
import { readPhoto, type PhotoModels, type RunModel } from "./photoReader";
import type { Pixels } from "./textFinder";

/** Reads photos off the main thread, so the app keeps responding. */

export interface PhotoRequest {
  /** Where the model files are (`<app>/ocr/`). */
  base: string;
  small: Pixels;
  photo: Pixels;
}

let models: Promise<PhotoModels> | undefined;

const load = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}`);
  return response;
};

const loadModels = async (base: string): Promise<PhotoModels> => {
  // One thread: more need headers a static host and file:// cannot give.
  ort.env.wasm.numThreads = 1;
  ort.env.logLevel = "error";
  const model = async (name: string): Promise<RunModel> => {
    const bytes = await (await load(`${base}${name}`)).arrayBuffer();
    const session = await ort.InferenceSession.create(new Uint8Array(bytes), {
      executionProviders: ["wasm"],
    });
    return async (input, shape) => {
      const tensor = new ort.Tensor("float32", input, shape);
      const result = await session.run({ [session.inputNames[0]]: tensor });
      return result[session.outputNames[0]].data as Float32Array;
    };
  };
  const find = await model("find.onnx");
  const read = await model("read.onnx");
  const letters = await (await load(`${base}letters.json`)).json();
  // The model's own order: the blank, the letters, then the space.
  return { find, read, letters: ["", ...(letters as string[]), " "] };
};

self.onmessage = async ({ data }: MessageEvent<PhotoRequest>) => {
  try {
    models ??= loadModels(data.base);
    const pieces = await readPhoto(data.small, data.photo, await models);
    self.postMessage({ pieces });
  } catch (error) {
    models = undefined;
    self.postMessage({
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
