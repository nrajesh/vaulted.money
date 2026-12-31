import type { Transaction } from "./dataProvider";

/** History of bulk actions. Device-only: never in backups, exports or sync. */

export type ChangeAction =
  | "categorize"
  | "link_transfers"
  | "cleanup_duplicates"
  | "csv_import"
  | "bill_scan"
  | "statement_import"
  | "generate_schedules"
  | "generate_budgets"
  | "delete_all"
  | "missed_payments";

export type ChangeOutcome = "changed" | "no_changes" | "cancelled" | "failed";

export interface ChangeValues {
  category: string;
  sub_category: string;
  transfer_id: string | null;
}

export interface ChangeRow {
  /** The transaction's id, or the schedule's or budget's (see `item`). */
  transaction_id: string;
  /** Absent for transactions. */
  item?: "schedule" | "budget";
  /** A generated item as it was made, so undo can tell it was edited since. */
  snapshot?: string;
  kind: "changed" | "added" | "removed";
  date: string;
  vendor: string;
  account: string;
  amount: number;
  currency: string;
  before?: ChangeValues;
  after?: ChangeValues;
  /** Kept for added rows, so undo can tell they were edited since. */
  remarks?: string;
  /** The full record, kept for removed rows so undo can put it back. */
  removed?: Transaction;
  source?: "history" | "ai";
  undone?: boolean;
}

export interface ChangeRun {
  id: string;
  ledger_id: string;
  created_at: string;
  action: ChangeAction;
  outcome: ChangeOutcome;
  rows: ChangeRow[];
  removed_count: number;
  undoable: boolean;
  provider?: string;
  /** Payees the AI gave no answer for. */
  unanswered?: string[];
  error?: string;
  safety_backup_id?: string;
}

/** Per ledger; the oldest runs are dropped first, never the latest one. */
export const CHANGE_RUN_LIMIT = 50;
export const CHANGE_ROW_LIMIT = 20_000;
