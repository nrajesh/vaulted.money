import type { Transaction } from "@/types/dataProvider";

/**
 * The balance of an account right after each of its transactions.
 *
 * It starts from the account's starting balance and adds that account's
 * transactions oldest first. Same-day transactions follow the order they were
 * saved in (then their id), so the figures never shuffle between devices or
 * reloads. Forecast rows are not real money yet: they never change a real
 * row's balance. Each gets a projected one, which is the real balance by then
 * plus everything forecast up to and including it.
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
  const ordered = [...transactions].sort(
    (a, b) =>
      dayOf(a.date).localeCompare(dayOf(b.date)) ||
      time(a.created_at) - time(b.created_at) ||
      time(a.date) - time(b.date) ||
      a.id.localeCompare(b.id),
  );

  const running = new Map<string, number>();
  const forecast = new Map<string, number>();
  // Cents, so a long list of amounts does not drift (0.1 + 0.2).
  const cents = (value: number) => Math.round(value * 100) / 100;
  const result = new Map<string, number>();
  for (const transaction of ordered) {
    const account = key(transaction.account);
    const real = running.get(account) ?? startingBalances.get(account) ?? 0;
    const due = forecast.get(account) ?? 0;
    if (transaction.is_projected) {
      const total = cents(due + transaction.amount);
      forecast.set(account, total);
      result.set(transaction.id, cents(real + total));
    } else {
      const after = cents(real + transaction.amount);
      running.set(account, after);
      result.set(transaction.id, after);
    }
  }
  return result;
}
