import type { ConvertedAttachment } from "@/utils/attachments/convertAttachment";
import {
  extractBillFields,
  type BillFields,
  type ExtractOptions,
} from "./extractBillFields";

/** One bill of a batch, as the review screen gets it. */
export interface ScannedBill {
  /** Position in the batch; stable key for the review rows. */
  index: number;
  fileName: string;
  /** Converted and ready to attach; absent when the file could not be used. */
  file?: ConvertedAttachment;
  fields: BillFields;
  /**
   * The same file (same SHA-256) is already attached to a transaction, or
   * appears earlier in this batch. Such rows start unticked. Same date, payee
   * and amount with a different file is NOT this: repeat purchases are real.
   */
  sameFile?: { vendor?: string; date?: string; inBatch?: boolean };
  /** The text read from the bill, kept in memory for "Ask AI" only. */
  text?: string;
  /** Why the file could not be used (too large, unreadable). */
  error?: "too_large" | "unreadable";
}

export interface BatchDeps {
  convert: (file: File) => Promise<ConvertedAttachment>;
  readText: (file: File) => Promise<string>;
  /** The transaction an identical file is attached to, if any. */
  findSameFile: (
    sha256: string,
  ) => Promise<{ vendor: string; date: string } | undefined>;
  isTooLarge: (error: unknown) => boolean;
}

/**
 * Reads bills one at a time (never in parallel: one OCR engine, bounded
 * memory on old phones). Cancelling stops before the next bill and returns
 * what was read so far. A bill that fails never stops the others.
 */
export const scanBillBatch = async (
  files: File[],
  deps: BatchDeps,
  options: ExtractOptions & {
    signal?: AbortSignal;
    onProgress?: (done: number, total: number) => void;
  } = {},
): Promise<ScannedBill[]> => {
  const results: ScannedBill[] = [];
  const seen = new Set<string>();
  options.onProgress?.(0, files.length);
  for (const [index, source] of files.entries()) {
    if (options.signal?.aborted) break;
    let bill: ScannedBill;
    try {
      const file = await deps.convert(source);
      // A photo that cannot be read still becomes a row to fill in by hand.
      const text = await deps.readText(source).catch((error) => {
        if (options.signal?.aborted) throw error;
        return "";
      });
      bill = {
        index,
        fileName: source.name,
        file,
        fields: extractBillFields(text, options),
        text,
      };
      if (seen.has(file.sha256)) {
        bill.sameFile = { inBatch: true };
      } else {
        const attached = await deps.findSameFile(file.sha256);
        if (attached) bill.sameFile = attached;
      }
      seen.add(file.sha256);
    } catch (error) {
      if (options.signal?.aborted) break;
      bill = {
        index,
        fileName: source.name,
        fields: {},
        error: deps.isTooLarge(error) ? "too_large" : "unreadable",
      };
    }
    results.push(bill);
    options.onProgress?.(index + 1, files.length);
  }
  return results;
};

/** Whether a row can be added as it stands: every field filled. */
export interface ReviewRow {
  index: number;
  date: string;
  vendor: string;
  amount: string;
  ticked: boolean;
}

export const rowIsComplete = (row: ReviewRow) =>
  Boolean(row.date) && Boolean(row.vendor.trim()) && Number(row.amount) > 0;

/** A bill with an unclear or missing field, or one that failed, needs attention. */
export const needsAttention = (bill: ScannedBill) =>
  Boolean(bill.error) ||
  !bill.fields.date ||
  bill.fields.date.confidence === "low" ||
  !bill.fields.amount ||
  bill.fields.amount.confidence === "low" ||
  // A payee not used before is only a note: most first-time shops are read
  // correctly, and flagging them would mark nearly every row.
  !bill.fields.payee;
