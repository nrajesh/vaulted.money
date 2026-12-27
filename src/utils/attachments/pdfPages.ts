import { MAX_IMAGE_LONG_SIDE, MAX_PDF_PAGES, fitWithin } from "./limits";
import { UnreadableAttachmentError } from "./errors";
import { openPdf } from "./pdfjs";

/**
 * Renders the first pages of a PDF, stacked top to bottom, onto one canvas
 * whose long side fits MAX_IMAGE_LONG_SIDE. Each page is drawn at its final
 * size, so no full-resolution canvas is made. Used for PDFs too large to keep.
 */
export const renderPdfToCanvas = async (
  data: ArrayBuffer,
  password?: string,
): Promise<HTMLCanvasElement> => {
  let pdf: Awaited<ReturnType<typeof openPdf>> | undefined;
  try {
    pdf = await openPdf(data, password);
    const pageCount = Math.min(pdf.numPages, MAX_PDF_PAGES);
    const pages = [];
    for (let n = 1; n <= pageCount; n++) pages.push(await pdf.getPage(n));
    const viewports = pages.map((page) => page.getViewport({ scale: 1 }));
    const width = Math.max(...viewports.map((v) => v.width));
    const height = viewports.reduce((sum, v) => sum + v.height, 0);
    const size = fitWithin(width, height, MAX_IMAGE_LONG_SIDE);
    const scale = size.width / width;

    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No 2D canvas");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size.width, size.height);

    let top = 0;
    for (const page of pages) {
      const viewport = page.getViewport({ scale });
      context.save();
      context.translate(0, top);
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      context.restore();
      top += viewport.height;
      page.cleanup();
    }
    return canvas;
  } catch (error) {
    throw new UnreadableAttachmentError(error);
  } finally {
    await pdf?.loadingTask.destroy();
  }
};

/** Long side of each page drawn for reading text (OCR): finer than a kept copy. */
export const OCR_PAGE_LONG_SIDE = 2400;

/**
 * Renders each of the first pages of a PDF onto its own canvas, for reading
 * its text. Stacking the pages into one 1600px picture, as the kept copy
 * does, left a photo placed on a small page (a receipt "saved as PDF") a few
 * hundred pixels wide, too small to read. One page at a time, each up to
 * OCR_PAGE_LONG_SIDE, keeps the text large and only one canvas in memory.
 */
export async function* renderPdfPagesForOcr(
  data: ArrayBuffer,
  password?: string,
): AsyncGenerator<HTMLCanvasElement> {
  let pdf: Awaited<ReturnType<typeof openPdf>> | undefined;
  try {
    pdf = await openPdf(data, password);
    const pageCount = Math.min(pdf.numPages, MAX_PDF_PAGES);
    for (let n = 1; n <= pageCount; n++) {
      const page = await pdf.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const scale = OCR_PAGE_LONG_SIDE / Math.max(base.width, base.height);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No 2D canvas");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      page.cleanup();
      yield canvas;
    }
  } catch (error) {
    throw new UnreadableAttachmentError(error);
  } finally {
    await pdf?.loadingTask.destroy();
  }
}
