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
): Promise<HTMLCanvasElement> => {
  let pdf: Awaited<ReturnType<typeof openPdf>> | undefined;
  try {
    pdf = await openPdf(data);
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
