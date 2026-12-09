/**
 * Loads pdf.js only when a PDF is opened or converted, so it stays out of the
 * start-up bundle. The legacy build runs on the oldest supported WebViews
 * (iOS 16, Android 8). The worker is a Vite asset URL, which also resolves
 * under Electron's file:// pages.
 */
type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");

let loading: Promise<PdfJs> | undefined;

export const loadPdfJs = (): Promise<PdfJs> => {
  loading ??= (async () => {
    const [pdfjs, worker] = await Promise.all([
      import("pdfjs-dist/legacy/build/pdf.mjs"),
      import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  })();
  loading.catch(() => {
    loading = undefined;
  });
  return loading;
};

/** Opens a PDF from bytes. pdf.js takes ownership of the buffer it is given. */
export const openPdf = async (data: ArrayBuffer) => {
  const pdfjs = await loadPdfJs();
  return pdfjs.getDocument({
    data: new Uint8Array(data.slice(0)),
  }).promise;
};
