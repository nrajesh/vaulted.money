import { format } from "date-fns";
import type { Transaction } from "@/types/dataProvider";
import { transferCounterpartyAccount } from "@/utils/transferCounterparty";

/**
 * The record "Duplicate" adds: the same transaction without its id, its
 * schedule link or projection flags, and with "(Copy)" added to the notes so
 * the two are easy to tell apart. Shared by the row menu and the details
 * panel.
 */
export function duplicateTransactionPayload(
  transaction: Transaction,
): Omit<Transaction, "id" | "created_at"> & { singleSided?: boolean } {
  const { id: _id, created_at: _createdAt, ...rest } = transaction;
  return {
    ...rest,
    // A row that was never half of a transfer stays one row, even when its
    // payee happens to share a name with an account (a transfer pair is made
    // only from a row that already was one).
    singleSided: !transaction.transfer_id,
    remarks: `${transaction.remarks ?? ""} (Copy)`.trim(),
    recurrence_id: undefined,
    is_scheduled_origin: undefined,
    is_projected: undefined,
    recurrence_frequency: undefined,
    recurrence_end_date: undefined,
  };
}

/**
 * What Duplicate opens the add window with: a new transaction dated today,
 * changed and saved by the user, so it needs no "(Copy)" note.
 */
export function transactionCopyToEdit(
  transaction: Transaction,
  all: Transaction[],
  now = new Date(),
) {
  return {
    ...duplicateTransactionPayload(transaction),
    date: `${format(now, "yyyy-MM-dd")}T12:00:00`,
    // "Projected" is the list's own filler on a future entry.
    remarks:
      transaction.is_projected && transaction.remarks === "Projected"
        ? ""
        : (transaction.remarks ?? ""),
    // A linked transfer may name its other side only through the link.
    vendor:
      transaction.vendor || transferCounterpartyAccount(transaction, all) || "",
  };
}
