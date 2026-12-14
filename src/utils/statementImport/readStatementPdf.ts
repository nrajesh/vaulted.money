import { openPdf } from "@/utils/attachments/pdfjs";
import type { PlacedText } from "@/utils/billScan/readBillText";

/** Statements run long; this bounds memory and time on old phones. */
export const MAX_STATEMENT_PAGES = 100;

/** The PDF has no text to read (a scan or photo of a statement). */
export class StatementHasNoTextError extends Error {
  constructor() {
    super("This statement has no text to read.");
    this.name = "StatementHasNoTextError";
  }
}

/** The PDF has more pages than are read; importing part would miss rows. */
export class StatementTooLongError extends Error {
  constructor(readonly pageCount: number) {
    super(
      `This statement has ${pageCount} pages; at most ${MAX_STATEMENT_PAGES} are read.`,
    );
    this.name = "StatementTooLongError";
  }
}

/**
 * The text of every page of a statement PDF with where each piece sits,
 * read on the device with pdf.js. A protected PDF needs its password; the
 * error from `openPdf` says so (`pdfPasswordProblem`). The password is used
 * only to open the file here and is never stored.
 */
export const readStatementPdf = async (
  data: ArrayBuffer,
  password?: string,
): Promise<{ pages: PlacedText[][]; pageCount: number }> => {
  const pdf = await openPdf(data, password);
  try {
    if (pdf.numPages > MAX_STATEMENT_PAGES) {
      throw new StatementTooLongError(pdf.numPages);
    }
    const pages: PlacedText[][] = [];
    let characters = 0;
    for (let n = 1; n <= pdf.numPages; n++) {
      const content = await (await pdf.getPage(n)).getTextContent();
      const placed: PlacedText[] = [];
      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        characters += item.str.trim().length;
        placed.push({
          text: item.str,
          x: item.transform[4],
          y: item.transform[5],
          height: item.height,
        });
      }
      pages.push(placed);
    }
    if (characters < 20) throw new StatementHasNoTextError();
    return { pages, pageCount: pdf.numPages };
  } finally {
    void pdf.loadingTask.destroy();
  }
};
