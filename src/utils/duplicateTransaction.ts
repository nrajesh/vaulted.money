import { format } from "date-fns";
import type { ScheduledTransaction, Transaction } from "@/types/dataProvider";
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

/**
 * The schedule "Duplicate" adds on the Upcoming bills screen: the same payee,
 * amount, account, category, interval, dates and notes, without its id. The
 * transfer link is dropped because a link joins exactly two schedules; when
 * the payee is an account, addScheduledTransaction links the copy to a new
 * pair of its own.
 */
export function duplicateScheduledTransactionPayload(
  schedule: ScheduledTransaction,
): Omit<ScheduledTransaction, "id" | "created_at"> {
  const {
    id: _id,
    created_at: _createdAt,
    transfer_id: _transferId,
    ...rest
  } = schedule;
  return rest;
}
