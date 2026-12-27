import { MAX_ATTACHMENT_BYTES } from "./limits";
import { openPdf, pdfPasswordProblem } from "./pdfjs";

/**
 * Passwords for locked PDFs. The password is asked when needed, used only to
 * open the file and kept in memory just long enough to try it on the next
 * locked file of the same batch. It is never stored.
 */
export class LockedPdfError extends Error {
  constructor() {
    super("This PDF is locked");
    this.name = "LockedPdfError";
  }
}

export type PdfPasswordAsker = (question: {
  fileName: string;
  wrong: boolean;
}) => Promise<string | null>;

let asker: PdfPasswordAsker | undefined;
let lastPassword: string | undefined;

export const setPdfPasswordAsker = (next: PdfPasswordAsker | undefined) => {
  asker = next;
};

export const forgetPdfPasswords = () => {
  lastPassword = undefined;
};

/** `undefined` when the file opens without a password (or is not a PDF). */
export const passwordFor = async (file: File): Promise<string | undefined> => {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name))
    return undefined;
  // Too large is reported by the step that converts it.
  if (file.size > MAX_ATTACHMENT_BYTES) return undefined;
  const data = await file.arrayBuffer();
  const problem = async (password?: string) => {
    try {
      const pdf = await openPdf(data, password);
      void pdf.loadingTask.destroy();
      return undefined;
    } catch (error) {
      // A damaged file is reported by the step that reads it.
      return pdfPasswordProblem(error);
    }
  };
  if (!(await problem())) return undefined;
  if (lastPassword && !(await problem(lastPassword))) return lastPassword;
  let wrong = false;
  for (;;) {
    const password = await asker?.({ fileName: file.name, wrong });
    if (!password) throw new LockedPdfError();
    if (!(await problem(password))) return (lastPassword = password);
    wrong = true;
  }
};
