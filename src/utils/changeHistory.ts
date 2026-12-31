/**
 * Records what a bulk action did by reading the ledger's transactions before
 * and after it, so every caller (screens and the Local API) records the same
 * way. Recording never blocks or fails the action itself.
 */
import { formatDateToYYYYMMDD, toStoredDate } from "@/lib/utils";
import type { DataProvider, Transaction } from "@/types/dataProvider";
import { undoGenerated } from "@/utils/generatedHistory";
import type {
  ChangeAction,
  ChangeOutcome,
  ChangeRow,
  ChangeRun,
  ChangeValues,
} from "@/types/changeHistory";

export interface ChangeMeta {
  ledgerId: string;
  action: ChangeAction;
  provider?: string;
  unanswered?: string[];
  /** Where each categorised transaction's answer came from, by id. */
  sources?: Record<string, "history" | "ai">;
  /** For imports that replace or tidy up: too many removals to keep. */
  countRemovalsOnly?: boolean;
  safetyBackupId?: string;
  /*
   * What the action can touch. The ledger is compared before and after, so
   * without these a delete, sync or script running at the same time would be
   * recorded as part of this run, and undoing the run would reverse it.
   */
  ids?: string[];
  kinds?: ChangeRow["kind"][];
}

const valuesOf = (t: Transaction): ChangeValues => ({
  category: t.category ?? "",
  sub_category: t.sub_category ?? "",
  transfer_id: t.transfer_id || null,
});

const sameValues = (a: ChangeValues, b: ChangeValues) =>
  a.category === b.category &&
  a.sub_category === b.sub_category &&
  a.transfer_id === b.transfer_id;

export const toChangeRow = (
  t: Transaction,
  kind: ChangeRow["kind"],
): ChangeRow => ({
  transaction_id: t.id,
  kind,
  date: t.date,
  vendor: t.vendor,
  account: t.account,
  amount: t.amount,
  currency: t.currency,
});

const addedRow = (t: Transaction): ChangeRow => ({
  ...toChangeRow(t, "added"),
  after: valuesOf(t),
  remarks: t.remarks ?? "",
});

const diff = (
  before: Transaction[],
  after: Transaction[],
  meta: ChangeMeta,
): ChangeRow[] => {
  const earlier = new Map(before.map((t) => [t.id, t]));
  const rows: ChangeRow[] = [];
  for (const now of after) {
    const was = earlier.get(now.id);
    earlier.delete(now.id);
    if (!was) {
      rows.push(addedRow(now));
    } else if (!sameValues(valuesOf(was), valuesOf(now))) {
      rows.push({
        ...toChangeRow(now, "changed"),
        before: valuesOf(was),
        after: valuesOf(now),
        ...(meta.sources?.[now.id] && { source: meta.sources[now.id] }),
      });
    }
  }
  for (const gone of earlier.values()) {
    rows.push({ ...toChangeRow(gone, "removed"), removed: gone });
  }
  const ids = meta.ids && new Set(meta.ids);
  return rows.filter((row) => {
    if (ids && !ids.has(row.transaction_id)) return false;
    if (meta.kinds && !meta.kinds.includes(row.kind)) return false;
    // An import only adds, replaces and links; any other difference in an
    // existing row was made by someone else.
    if (meta.action !== "csv_import" && meta.action !== "delete_all")
      return true;
    if (row.kind === "removed") return !!meta.countRemovalsOnly;
    return (
      row.kind === "added" || row.before?.transfer_id !== row.after?.transfer_id
    );
  });
};

/**
 * Sent on `window` each time a run is saved, by whatever screen or script
 * saved it. The Change history page listens and reloads, so a cleanup (remove
 * duplicates, categorize, detect transfers...) shows up even when the page was
 * already open. Without it, only the one save that remembered to invalidate
 * the query refreshed the page.
 */
export const CHANGE_RUN_SAVED_EVENT = "vm:change-run-saved";

const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const save = async (
  dp: DataProvider,
  meta: ChangeMeta,
  outcome: ChangeOutcome,
  rows: ChangeRow[],
  error?: string,
): Promise<string | null> => {
  const kept = meta.countRemovalsOnly
    ? rows.filter((row) => row.kind !== "removed")
    : rows;
  try {
    const run = await dp.saveChangeRun({
      ledger_id: meta.ledgerId,
      action: meta.action,
      outcome,
      rows: kept,
      removed_count: rows.filter((row) => row.kind === "removed").length,
      undoable: !meta.countRemovalsOnly && kept.length > 0,
      ...(meta.provider && { provider: meta.provider }),
      ...(meta.unanswered?.length && { unanswered: meta.unanswered }),
      ...(meta.safetyBackupId && { safety_backup_id: meta.safetyBackupId }),
      ...(error && { error }),
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(CHANGE_RUN_SAVED_EVENT));
    }
    return run.id;
  } catch (failure) {
    console.error("Could not save the change history", failure);
    return null;
  }
};

const snapshot = async (dp: DataProvider, ledgerId: string) => {
  try {
    return await dp.getTransactions(ledgerId);
  } catch (error) {
    console.error("Could not read transactions for the history", error);
    return null;
  }
};

export async function recordChanges<T>(
  dp: DataProvider,
  meta: ChangeMeta,
  run: () => Promise<T>,
): Promise<{ result: T; runId: string | null }> {
  const before = await snapshot(dp, meta.ledgerId);
  const finish = async (failure?: string) => {
    const after = before && (await snapshot(dp, meta.ledgerId));
    if (!before || !after) return null;
    const rows = diff(before, after, meta);
    const outcome = failure ? "failed" : rows.length ? "changed" : "no_changes";
    return save(dp, meta, outcome, rows, failure);
  };
  let result: T;
  try {
    result = await run();
  } catch (error) {
    await finish(message(error));
    throw error;
  }
  return { result, runId: await finish() };
}

/** A run that ended without writing anything. */
export const recordOutcome = (
  dp: DataProvider,
  meta: ChangeMeta,
  outcome: Exclude<ChangeOutcome, "changed">,
  error?: string,
) => save(dp, meta, outcome, [], error);

/** An action that only added the entries given, which it already knows. */
export const recordAdded = (
  dp: DataProvider,
  meta: ChangeMeta,
  added: Transaction[],
) => save(dp, meta, "changed", added.map(addedRow));

/** Undone missed payments wait for an answer again, on both sides. */
async function askAgain(
  dp: DataProvider,
  ledgerId: string,
  entries: Transaction[],
) {
  const schedules = await dp.getScheduledTransactions(ledgerId);
  for (const schedule of schedules) {
    const days = entries
      .filter((entry) => {
        const own = schedules.find((s) => s.id === entry.recurrence_id);
        return (
          own &&
          (own.id === schedule.id ||
            (!!own.transfer_id && own.transfer_id === schedule.transfer_id))
        );
      })
      .map((entry) => toStoredDate(formatDateToYYYYMMDD(entry.date)));
    if (!days.length) continue;
    await dp.updateScheduledTransaction({
      ...schedule,
      missed_dates: [...new Set([...(schedule.missed_dates ?? []), ...days])],
    });
  }
}

/** Whether the transaction is still as the run left it. */
const unchangedSince = (row: ChangeRow, now: Transaction) =>
  now.date === row.date &&
  now.vendor === row.vendor &&
  now.account === row.account &&
  now.amount === row.amount &&
  (row.remarks === undefined || (now.remarks ?? "") === row.remarks) &&
  !!row.after &&
  sameValues(valuesOf(now), row.after);

/**
 * Reverses a run, or the rows asked for. Rows edited since the run are
 * skipped, and a removed row is not put back if its account is gone.
 * All or nothing: rows reversed before a failure would count as edited on the
 * next try, and half a transfer could then never be undone.
 */
export async function undoRun(
  dp: DataProvider,
  runId: string,
  transactionIds?: string[],
): Promise<{ undone: number; skipped: number }> {
  const run = await dp.getChangeRun(runId);
  return run?.action === "generate_schedules" ||
    run?.action === "generate_budgets"
    ? undoGenerated(dp, run, transactionIds)
    : dp.allOrNothing(() => undoRows(dp, runId, transactionIds));
}

async function undoRows(
  dp: DataProvider,
  runId: string,
  transactionIds?: string[],
): Promise<{ undone: number; skipped: number }> {
  const run = await dp.getChangeRun(runId);
  if (!run || !run.undoable) return { undone: 0, skipped: 0 };

  const open = run.rows.filter((row) => !row.undone);
  const asked = new Set(transactionIds ?? open.map((r) => r.transaction_id));
  // The two legs of a transfer are undone together.
  const linkOf = (row: ChangeRow) => {
    if (row.kind === "added") return row.after?.transfer_id;
    if (row.kind === "removed") return row.removed?.transfer_id;
    return row.after?.transfer_id !== row.before?.transfer_id
      ? row.after?.transfer_id
      : null;
  };
  const links = new Set(
    open.filter((r) => asked.has(r.transaction_id)).map(linkOf),
  );
  const rows = open.filter((row) => {
    const link = linkOf(row);
    return asked.has(row.transaction_id) || (!!link && links.has(link));
  });

  const current = new Map(
    (await dp.getTransactions(run.ledger_id)).map((t) => [t.id, t]),
  );
  const accounts = new Set(
    (await dp.getAllVendors(run.ledger_id))
      .filter((v) => v.is_account)
      .map((v) => v.name),
  );
  const canUndo = (row: ChangeRow) => {
    const now = current.get(row.transaction_id);
    if (row.kind === "removed") {
      return !now && !!row.removed && accounts.has(row.removed.account);
    }
    return !!now && unchangedSince(row, now);
  };
  const undoing = new Set(rows.map((r) => r.transaction_id));
  // Deleting one added leg must not leave its partner pointing at nothing.
  const hasPartnerElsewhere = (row: ChangeRow) =>
    row.kind === "added" &&
    !!linkOf(row) &&
    [...current.values()].some(
      (t) => t.transfer_id === linkOf(row) && !undoing.has(t.id),
    );
  const blocked = (row: ChangeRow) => !canUndo(row) || hasPartnerElsewhere(row);
  const brokenLinks = new Set(
    rows.filter((r) => linkOf(r) && blocked(r)).map(linkOf),
  );

  const done = new Set<string>();
  const deletions: string[] = [];
  for (const row of rows) {
    const link = linkOf(row);
    if (blocked(row) || (link && brokenLinks.has(link))) continue;
    if (row.kind === "added") {
      deletions.push(row.transaction_id);
    } else if (row.kind === "removed") {
      await dp.updateTransaction(row.removed!);
    } else {
      await dp.updateTransaction({
        ...current.get(row.transaction_id)!,
        ...row.before!,
        transfer_id: row.before!.transfer_id ?? undefined,
      });
    }
    done.add(row.transaction_id);
  }
  if (deletions.length) await dp.deleteMultipleTransactions(deletions);
  if (run.action === "missed_payments")
    await askAgain(
      dp,
      run.ledger_id,
      deletions.map((id) => current.get(id)!),
    );

  if (done.size) {
    const updated: ChangeRun = {
      ...run,
      rows: run.rows.map((row) =>
        done.has(row.transaction_id) ? { ...row, undone: true } : row,
      ),
    };
    await dp.updateChangeRun(updated);
  }
  return { undone: done.size, skipped: rows.length - done.size };
}
