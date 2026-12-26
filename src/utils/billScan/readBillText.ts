import { drawImageFileScaled } from "@/utils/attachments/imageCodec";
import { MAX_PDF_PAGES } from "@/utils/attachments/limits";
import { openPdf } from "@/utils/attachments/pdfjs";
import { renderPdfPagesForOcr } from "@/utils/attachments/pdfPages";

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
// The path is kept in a variable: Vite's dev server rewrites a literal
// `new URL("…", import.meta.url)` and drops the trailing slash, which made
// every file name run into the folder name (`ocrworker.min.js`).
const OCR_FOLDER = "../ocr/";
const ocrBase = () => new URL(OCR_FOLDER, import.meta.url).href;

/** A piece of text on a PDF page and where it starts. */
export interface PlacedText {
  text: string;
  x: number;
  y: number;
  height: number;
}

/**
 * Puts a page's text back into the rows a person sees (spec 036). pdf.js
 * returns text in drawing order, which for a table is often every label
 * first and every value after, so "Transaction Amount" and "148000.0" would
 * land far apart. Grouping by height on the page and sorting by x puts each
 * label beside its value again: "Transaction Amount  148000.0". Cells are
 * joined with two spaces so a later step can still tell them apart.
 */
export const textRows = (items: PlacedText[]): string[] => {
  const pieces = items
    .filter((item) => item.text.trim())
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: PlacedText[][] = [];
  for (const piece of pieces) {
    const row = rows[rows.length - 1];
    // Same row when the baselines are within half a line of each other.
    const tolerance = Math.max(2, (piece.height || 10) / 2);
    if (row && Math.abs(row[0].y - piece.y) <= tolerance) row.push(piece);
    else rows.push([piece]);
  }
  return rows.map((row) =>
    row
      .sort((a, b) => a.x - b.x)
      .map((piece) => piece.text.trim())
      .join("  "),
  );
};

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

type OcrWorker = Awaited<
  ReturnType<(typeof import("tesseract.js"))["createWorker"]>
>;

/**
 * Reads bills one after another with a single OCR engine, started on the
 * first photo and kept for the rest: starting it costs seconds and tens of
 * megabytes, which old phones cannot spend once per bill. `close()` stops it;
 * a cancelled batch calls it at once, ending any read in progress.
 */
export const createBillReader = (appLanguage = "en") => {
  const languages = ocrLanguagesFor(appLanguage);
  let worker: Promise<OcrWorker> | undefined;
  let closed = false;

  const startWorker = async () => {
    const { createWorker, OEM } = await import("tesseract.js");
    const base = ocrBase();
    return createWorker(languages, OEM.LSTM_ONLY, {
      workerPath: `${base}worker.min.js`,
      corePath: `${base}core/`,
      langPath: `${base}lang`,
      gzip: true,
      workerBlobURL: false,
      // The data ships with the app; a second copy in storage helps nobody.
      cacheMethod: "none",
    });
  };

  const ocr = async (image: HTMLCanvasElement) => {
    if (closed) throw new DOMException("Cancelled", "AbortError");
    worker ??= startWorker();
    const { data } = await (await worker).recognize(image);
    return data.text;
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
          texts.push(await ocr(page));
        }
        return texts.join("\n");
      }
      return ocr(await drawImageFileScaled(file));
    },
    async close() {
      closed = true;
      const running = worker;
      worker = undefined;
      if (running) await (await running).terminate().catch(() => undefined);
    },
  };
};

/** One bill, with an engine of its own that is stopped afterwards. */
export const readBillText = async (
  file: File,
  options: {
    appLanguage?: string;
    signal?: AbortSignal;
    password?: string;
  } = {},
): Promise<string> => {
  const reader = createBillReader(options.appLanguage);
  const stop = () => void reader.close();
  options.signal?.addEventListener("abort", stop, { once: true });
  try {
    return await reader.read(file, options.password);
  } finally {
    options.signal?.removeEventListener("abort", stop);
    await reader.close();
  }
};
