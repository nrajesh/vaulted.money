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

/**
 * Opens a PDF from bytes. pdf.js takes ownership of the buffer it is given.
 * A protected PDF needs its password; without one (or with a wrong one)
 * pdf.js rejects with a PasswordException (see `pdfPasswordProblem`).
 */
export const openPdf = async (data: ArrayBuffer, password?: string) => {
  const pdfjs = await loadPdfJs();
  return pdfjs.getDocument({
    data: new Uint8Array(data.slice(0)),
    ...(password ? { password } : {}),
  }).promise;
};

/** Whether an error from `openPdf` means a password is needed or was wrong. */
export const pdfPasswordProblem = (
  error: unknown,
): "needed" | "wrong" | undefined => {
  if (!error || typeof error !== "object") return undefined;
  const { name, code } = error as { name?: string; code?: number };
  if (name !== "PasswordException") return undefined;
  // pdf.js PasswordResponses: 1 = NEED_PASSWORD, 2 = INCORRECT_PASSWORD.
  return code === 2 ? "wrong" : "needed";
};
