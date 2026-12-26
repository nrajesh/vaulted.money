import { MAX_PDF_PAGES } from "@/utils/attachments/limits";
import { openPdf } from "@/utils/attachments/pdfjs";
import { renderPdfPagesForOcr } from "@/utils/attachments/pdfPages";
import { drawPhotoForReading, pixelsForReading } from "./drawPhotoForReading";
import type { PhotoRequest } from "./photoWorker";
import { rowsFromPhoto, type PhotoPiece } from "./photoRows";
import { textRows, type PlacedText } from "./textRows";

export { textRows, type PlacedText };

/**
 * The text of a bill, read on the device (spec 036), the same way on every
 * platform. A PDF with a text layer is read directly with pdf.js; photos and
 * scanned PDFs go through two PP-OCRv6 models (`photoReader.ts`), made for
 * photos of all kinds, in a worker. The models ship with the app under `ocr/`
 * (scripts/ocrAssets.mjs) and are only loaded when a scan starts. One model
 * covers English, Dutch, Spanish, German, Chinese and more.
 * Nothing is sent anywhere.
 */

/** Below this many characters a PDF is treated as a scan and read by OCR. */
const MIN_PDF_TEXT = 20;

// The OCR files sit beside the built assets: `<app>/ocr/`. Resolved from
// this module's own URL so it works under file:// (Electron), the app's
// local server (Capacitor) and any page path on the web.
// The path is kept in a variable: Vite's dev server rewrites a literal
// `new URL("…", import.meta.url)` and drops the trailing slash, which made
// every file name run into the folder name (`ocrread.onnx`).
const OCR_FOLDER = "../ocr/";
const ocrBase = () => new URL(OCR_FOLDER, import.meta.url).href;

const pdfText = async (data: ArrayBuffer, password?: string) => {
  const pdf = await openPdf(data, password);
  try {
    const pages: string[] = [];
    for (let n = 1; n <= Math.min(pdf.numPages, MAX_PDF_PAGES); n++) {
      const content = await (await pdf.getPage(n)).getTextContent();
      const placed: PlacedText[] = [];
      for (const item of content.items) {
        if (!("str" in item)) continue;
        placed.push({
          text: item.str,
          x: item.transform[4],
          y: item.transform[5],
          height: item.height,
        });
      }
      pages.push(textRows(placed).join("\n"));
    }
    return pages.join("\n");
  } finally {
    void pdf.loadingTask.destroy();
  }
};

const cancelled = () => new DOMException("Cancelled", "AbortError");

/**
 * Reads bills one after another with a single worker, started on the first
 * photo and kept for the rest: loading the models costs seconds and tens of
 * megabytes, which old phones cannot spend once per bill. `close()` stops it;
 * a cancelled batch calls it at once, ending any read in progress.
 */
export const createBillReader = () => {
  let worker: Worker | undefined;
  let closed = false;
  let stopReading: ((reason: Error) => void) | undefined;

  const readPixels = async (
    pixels: Omit<PhotoRequest, "base">,
  ): Promise<string> => {
    if (closed) throw cancelled();
    worker ??= new Worker(new URL("./photoWorker.ts", import.meta.url), {
      type: "module",
    });
    const running = worker;
    try {
      const pieces = await new Promise<PhotoPiece[]>((resolve, reject) => {
        stopReading = reject;
        running.onmessage = ({ data }) =>
          data.pieces ? resolve(data.pieces) : reject(new Error(data.error));
        running.onerror = (event) =>
          reject(new Error(event.message || "The reader did not start"));
        const request: PhotoRequest = { ...pixels, base: ocrBase() };
        running.postMessage(request, [
          request.small.data.buffer,
          request.photo.data.buffer,
        ]);
      });
      return rowsFromPhoto(pieces).join("\n");
    } finally {
      stopReading = undefined;
    }
  };

  return {
    async read(file: File, password?: string): Promise<string> {
      if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
        const data = await file.arrayBuffer();
        const text = await pdfText(data, password);
        if (text.replace(/\s/g, "").length >= MIN_PDF_TEXT) return text;
        // A scan or a photo saved as PDF: read each page on its own, large.
        const texts: string[] = [];
        for await (const page of renderPdfPagesForOcr(data, password)) {
          texts.push(
            await readPixels(
              pixelsForReading({
                source: page,
                width: page.width,
                height: page.height,
              }),
            ),
          );
        }
        return texts.join("\n");
      }
      return readPixels(await drawPhotoForReading(file));
    },
    async close() {
      closed = true;
      worker?.terminate();
      worker = undefined;
      stopReading?.(cancelled());
    },
  };
};

/** One bill, with an engine of its own that is stopped afterwards. */
export const readBillText = async (
  file: File,
  options: {
    signal?: AbortSignal;
    password?: string;
  } = {},
): Promise<string> => {
  const reader = createBillReader();
  const stop = () => void reader.close();
  options.signal?.addEventListener("abort", stop, { once: true });
  try {
    return await reader.read(file, options.password);
  } finally {
    options.signal?.removeEventListener("abort", stop);
    await reader.close();
  }
};
