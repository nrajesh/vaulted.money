import type { PlacedText } from "@/utils/billScan/readBillText";
import {
  StatementHasNoTextError,
  StatementTooLongError,
} from "@/utils/statementImport/readStatementPdf";

/**
 * Stands in for `readStatementPdf` in API tests: pdf.js needs a browser.
 * Reads a simple PDF's `x y Td (text) Tj` operators with their positions.
 * A `%PASSWORD:<word>` comment line makes it act like a protected PDF,
 * and `%PAGES:<n>` like one with that many pages.
 */
export const fakeReadStatementPdf = async (
  data: ArrayBuffer,
  password?: string,
): Promise<{ pages: PlacedText[][]; pageCount: number }> => {
  const raw = new TextDecoder("latin1").decode(data);
  if (!raw.startsWith("%PDF")) throw new Error("not a PDF");
  const lock = raw.match(/%PASSWORD:(\S+)/)?.[1];
  if (lock && password !== lock) {
    throw Object.assign(new Error("password"), {
      name: "PasswordException",
      code: password ? 2 : 1,
    });
  }
  const pageCount = Number(raw.match(/%PAGES:(\d+)/)?.[1] ?? 1);
  if (pageCount > 100) throw new StatementTooLongError(pageCount);
  const placed = [
    ...raw.matchAll(/([\d.]+) ([\d.]+) Td \(((?:[^()\\]|\\.)*)\)\s*Tj/g),
  ].map((m) => ({ text: m[3], x: +m[1], y: +m[2], height: 10 }));
  if (placed.length === 0) throw new StatementHasNoTextError();
  return { pages: [placed], pageCount: 1 };
};
