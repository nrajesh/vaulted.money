import type { DataProvider, Transaction } from "@/types/dataProvider";
import { roundAmount } from "@/lib/utils";
import { recordChanges, type ChangeMeta } from "@/utils/changeHistory";

export interface StatementRowToAdd {
  date: string;
  vendor: string;
  /** Negative for money out, positive for money in. */
  amount: number;
  remarks?: string;
  /** This row's category; `target.category` when left out. */
  category?: string;
  sub_category?: string;
}

/**
 * Adds the ticked rows of a bank statement in one go, recorded as one
 * Change history entry whose undo removes them all. A bulk add creates no
 * names, so a new account, payee, category or sub-category typed in the
 * review is created first.
 */
export const saveStatementRows = async (
  dataProvider: DataProvider,
  ledgerId: string,
  rows: StatementRowToAdd[],
  target: { account: string; currency: string; category: string },
): Promise<{ added: Transaction[]; runId: string | null }> => {
  const meta: ChangeMeta = {
    ledgerId,
    action: "statement_import",
    kinds: ["added"],
    ids: [],
  };
  const { result: added, runId } = await recordChanges(
    dataProvider,
    meta,
    async () => {
      await dataProvider.ensurePayeeExists(target.account, true, ledgerId, {
        currency: target.currency,
      });
      const vendors = new Set(rows.map((row) => row.vendor.trim()));
      for (const vendor of vendors) {
        await dataProvider.ensurePayeeExists(vendor, false, ledgerId);
      }
      const categoryOf = (row: StatementRowToAdd) =>
        row.category?.trim() || target.category;
      // One at a time, so a name used on many rows is created once.
      const subsByCategory = new Map<string, Set<string>>();
      for (const row of rows) {
        const subs = subsByCategory.get(categoryOf(row)) ?? new Set<string>();
        if (row.sub_category?.trim()) subs.add(row.sub_category.trim());
        subsByCategory.set(categoryOf(row), subs);
      }
      for (const [category, subs] of subsByCategory) {
        const categoryId = await dataProvider.ensureCategoryExists(
          category,
          ledgerId,
        );
        if (!categoryId) continue;
        for (const sub of subs) {
          await dataProvider.ensureSubCategoryExists(sub, categoryId, ledgerId);
        }
      }
      const saved = await dataProvider.addMultipleTransactions(
        rows.map((row) => ({
          user_id: ledgerId,
          date: row.date,
          vendor: row.vendor.trim(),
          amount: row.amount,
          currency: target.currency,
          account: target.account,
          category: categoryOf(row),
          ...(row.sub_category?.trim()
            ? { sub_category: row.sub_category.trim() }
            : {}),
          ...(row.remarks ? { remarks: row.remarks } : {}),
        })),
      );
      meta.ids = saved.map((transaction) => transaction.id);
      return saved;
    },
  );
  return { added, runId };
};

/**
 * Rows already in the account: same day and same amount. Each existing
 * transaction answers for one statement row only, so two identical coffees
 * on a statement are not both hidden by one already entered.
 */
export const alreadyInAccount = (
  rows: { index: number; date: string; amount: number }[],
  existing: (Pick<Transaction, "account" | "date" | "amount"> & {
    currency?: string;
  })[],
  account: string,
): Set<number> => {
  const currency = existing.find((tx) => tx.account === account)?.currency;
  const keyOf = ({ date, amount }: { date: string; amount: number }) =>
    `${date.slice(0, 10)}|${roundAmount(amount, currency)}`;
  const pool = new Map<string, number>();
  for (const tx of existing) {
    if (tx.account !== account) continue;
    const key = keyOf(tx);
    pool.set(key, (pool.get(key) ?? 0) + 1);
  }
  const found = new Set<number>();
  for (const row of rows) {
    const key = keyOf(row);
    const left = pool.get(key) ?? 0;
    if (left > 0) {
      found.add(row.index);
      pool.set(key, left - 1);
    }
  }
  return found;
};
