/**
 * History for the schedules and budgets the app suggests and creates in one go.
 * Like the transaction history, it compares before and after, and undo leaves
 * anything the person has changed since.
 */
import type { DataProvider } from "@/types/dataProvider";
import type { ChangeRow, ChangeRun } from "@/types/changeHistory";

export type GeneratedAction = "generate_schedules" | "generate_budgets";

export interface GeneratedMeta {
  ledgerId: string;
  action: GeneratedAction;
  /** Names the generator set out to create: payees, or budget names. */
  created: string[];
}

/** What exists now, as history rows; also used by the demo data. */
export const generatedRows = async (
  dp: DataProvider,
  ledgerId: string,
  action: GeneratedAction,
): Promise<ChangeRow[]> => {
  if (action === "generate_schedules") {
    const schedules = await dp.getScheduledTransactions(ledgerId);
    return schedules.map((s) => ({
      transaction_id: s.id,
      item: "schedule",
      kind: "added",
      date: s.date,
      vendor: s.vendor,
      account: s.account,
      amount: s.amount,
      currency: s.currency,
      snapshot: JSON.stringify([
        s.date,
        s.vendor,
        s.account,
        s.amount,
        s.category,
        s.sub_category ?? "",
        s.frequency,
        s.end_date ?? "",
        s.remarks ?? "",
        // Only when set, so rows saved before these existed still match.
        ...(s.repeat_on || s.weekend_rule
          ? [s.repeat_on ?? "", s.weekend_rule ?? ""]
          : []),
      ]),
    }));
  }
  const budgets = await dp.getBudgetsWithSpending(ledgerId);
  return budgets.map((b) => ({
    transaction_id: b.id,
    item: "budget",
    kind: "added",
    date: b.start_date,
    vendor: [b.category_name, b.sub_category_name].filter(Boolean).join(" / "),
    account: "",
    amount: b.target_amount,
    currency: b.currency,
    // Not what was spent: that changes without anyone editing the budget.
    snapshot: JSON.stringify([
      b.category_name,
      b.sub_category_name ?? "",
      b.target_amount,
      b.currency,
      b.frequency,
      b.start_date,
      b.end_date ?? "",
      b.is_active ?? true,
    ]),
  }));
};

/** Runs the generator and records what it added. Recording never blocks it. */
export async function recordGenerated(
  dp: DataProvider,
  meta: GeneratedMeta,
  run: () => Promise<void>,
): Promise<string | null> {
  const read = () =>
    generatedRows(dp, meta.ledgerId, meta.action).catch((error) => {
      console.error("Could not read items for the history", error);
      return null;
    });
  const before = await read();
  const finish = async (error?: string) => {
    const after = before && (await read());
    if (!before || !after) return null;
    const had = new Set(before.map((row) => row.transaction_id));
    const names = new Set(meta.created);
    const rows = after.filter(
      (row) => !had.has(row.transaction_id) && names.has(row.vendor),
    );
    // Everything was already there: nothing worth listing.
    if (!rows.length && !error) return null;
    try {
      const saved = await dp.saveChangeRun({
        ledger_id: meta.ledgerId,
        action: meta.action,
        outcome: error ? "failed" : "changed",
        rows,
        removed_count: 0,
        undoable: rows.length > 0,
        ...(error && { error }),
      });
      return saved.id;
    } catch (failure) {
      console.error("Could not save the change history", failure);
      return null;
    }
  };
  try {
    await run();
  } catch (error) {
    await finish(error instanceof Error ? error.message : String(error));
    throw error;
  }
  return finish();
}

/** Removes the generated items that are still as they were made. */
export async function undoGenerated(
  dp: DataProvider,
  run: ChangeRun,
  ids?: string[],
): Promise<{ undone: number; skipped: number }> {
  if (!run.undoable) return { undone: 0, skipped: 0 };
  const action = run.action as GeneratedAction;
  const asked = run.rows.filter(
    (row) => !row.undone && (!ids || ids.includes(row.transaction_id)),
  );
  const current = new Map(
    (await generatedRows(dp, run.ledger_id, action)).map((row) => [
      row.transaction_id,
      row.snapshot,
    ]),
  );
  const done = new Set(
    asked
      .filter((row) => current.get(row.transaction_id) === row.snapshot)
      .map((row) => row.transaction_id),
  );
  if (!done.size) return { undone: 0, skipped: asked.length };
  await dp.allOrNothing(async () => {
    for (const id of done) {
      if (action === "generate_schedules") {
        await dp.deleteScheduledTransaction(id);
      } else {
        await dp.deleteBudget(id);
      }
    }
    await dp.updateChangeRun({
      ...run,
      rows: run.rows.map((row) =>
        done.has(row.transaction_id) ? { ...row, undone: true } : row,
      ),
    });
  });
  return { undone: done.size, skipped: asked.length - done.size };
}
