import type { Transaction } from "@/types/dataProvider";

/**
 * The balance of an account right after each of its transactions.
 *
 * It starts from the account's starting balance and adds that account's
 * transactions oldest first. Same-day transactions follow the order they were
 * saved in (then their id), so the figures never shuffle between devices or
 * reloads. Forecast rows are skipped: they are not real money yet.
 *
 * Always give it every transaction of the ledger, not a filtered list, or the
 * balances would change with the filter.
 */
export function computeRunningBalances(
  transactions: Pick<
    Transaction,
    "id" | "account" | "amount" | "date" | "created_at" | "is_projected"
  >[],
  startingBalances: ReadonlyMap<string, number>,
): Map<string, number> {
  const key = (account: string) => (account || "").trim().toLowerCase();
  const time = (value: string) => {
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  // The calendar day is read from the stored text, so two rows of one day
  // are ordered by when they were saved whatever time of day they carry.
  const dayOf = (value: string) => value.slice(0, 10);
  const ordered = transactions
    .filter((transaction) => !transaction.is_projected)
    .sort(
      (a, b) =>
        dayOf(a.date).localeCompare(dayOf(b.date)) ||
        time(a.created_at) - time(b.created_at) ||
        time(a.date) - time(b.date) ||
        a.id.localeCompare(b.id),
    );

  const running = new Map<string, number>();
  const result = new Map<string, number>();
  for (const transaction of ordered) {
    const account = key(transaction.account);
    const before = running.get(account) ?? startingBalances.get(account) ?? 0;
    // Cents, so a long list of amounts does not drift (0.1 + 0.2).
    const after = Math.round((before + transaction.amount) * 100) / 100;
    running.set(account, after);
    result.set(transaction.id, after);
  }
  return result;
}
