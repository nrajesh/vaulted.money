import { roundAmount } from "@/lib/utils";
import type { Transaction } from "@/types/dataProvider";
import { oldestFirst } from "@/utils/transactionOrder";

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
  transactions: (Pick<
    Transaction,
    "id" | "account" | "amount" | "date" | "created_at" | "is_projected"
  > & { currency?: string })[],
  startingBalances: ReadonlyMap<string, number>,
): Map<string, number> {
  const key = (account: string) => (account || "").trim().toLowerCase();
  const ordered = [...transactions].sort(oldestFirst);

  const running = new Map<string, number>();
  const forecast = new Map<string, number>();
  const result = new Map<string, number>();
  for (const transaction of ordered) {
    const account = key(transaction.account);
    // Rounded each time, so a long list of amounts does not drift.
    const round = (value: number) => roundAmount(value, transaction.currency);
    const real = running.get(account) ?? startingBalances.get(account) ?? 0;
    const due = forecast.get(account) ?? 0;
    if (transaction.is_projected) {
      const total = round(due + transaction.amount);
      forecast.set(account, total);
      result.set(transaction.id, round(real + total));
    } else {
      const after = round(real + transaction.amount);
      running.set(account, after);
      result.set(transaction.id, after);
    }
  }
  return result;
}
