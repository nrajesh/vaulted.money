import { drawImageFileScaled } from "@/utils/attachments/imageCodec";
import { MAX_PDF_PAGES } from "@/utils/attachments/limits";
import { openPdf } from "@/utils/attachments/pdfjs";
import { renderPdfToCanvas } from "@/utils/attachments/pdfPages";

/**
 * The text of a bill, read on the device (spec 036). A PDF with a text layer
 * is read directly with pdf.js; photos and scanned PDFs go through
 * tesseract.js, whose engine and language data ship with the app under
 * `ocr/` (scripts/ocrAssets.mjs) and are only loaded when a scan starts.
 * Nothing is sent anywhere.
 */

/** Below this many characters a PDF is treated as a scan and read by OCR. */
const MIN_PDF_TEXT = 20;

/** Tesseract languages to read with, by app language. English always. */
const OCR_LANGUAGES: Record<string, string[]> = {
  nl: ["nld"],
  es: ["spa"],
  de: ["deu"],
  zh: ["chi_sim", "chi_tra"],
};

export const ocrLanguagesFor = (appLanguage: string) => [
  "eng",
  ...(OCR_LANGUAGES[appLanguage.split("-")[0]] ?? []),
];

// The OCR files sit beside the built assets: `<app>/ocr/`. Resolved from
// this module's own URL so it works under file:// (Electron), the app's
// local server (Capacitor) and any page path on the web.
const ocrBase = () => new URL("../ocr/", import.meta.url).href;

const pdfText = async (data: ArrayBuffer) => {
  const pdf = await openPdf(data);
  try {
    const pages: string[] = [];
    for (let n = 1; n <= Math.min(pdf.numPages, MAX_PDF_PAGES); n++) {
      const content = await (await pdf.getPage(n)).getTextContent();
      pages.push(
        content.items
          .map((item) =>
            "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "",
          )
          .join(""),
      );
    }
    return pages.join("\n");
  } finally {
    void pdf.loadingTask.destroy();
  }
};

const ocr = async (
  image: HTMLCanvasElement,
  languages: string[],
  signal?: AbortSignal,
) => {
  const { createWorker, OEM } = await import("tesseract.js");
  const base = ocrBase();
  const worker = await createWorker(languages, OEM.LSTM_ONLY, {
    workerPath: `${base}worker.min.js`,
    corePath: `${base}core/`,
    langPath: `${base}lang`,
    gzip: true,
    workerBlobURL: false,
    // The data ships with the app; a second copy in storage helps nobody.
    cacheMethod: "none",
  });
  const stop = () => void worker.terminate();
  signal?.addEventListener("abort", stop, { once: true });
  try {
    const { data } = await worker.recognize(image);
    return data.text;
  } finally {
    signal?.removeEventListener("abort", stop);
    await worker.terminate().catch(() => undefined);
  }
};

export const readBillText = async (
  file: File,
  options: { appLanguage?: string; signal?: AbortSignal } = {},
): Promise<string> => {
  const languages = ocrLanguagesFor(options.appLanguage ?? "en");
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const data = await file.arrayBuffer();
    const text = await pdfText(data);
    if (text.replace(/\s/g, "").length >= MIN_PDF_TEXT) return text;
    return ocr(await renderPdfToCanvas(data), languages, options.signal);
  }
  return ocr(await drawImageFileScaled(file), languages, options.signal);
};
