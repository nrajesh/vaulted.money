import { countsAsSpendingOrIncome } from "@/utils/spendingTotals";
import type { Transaction } from "@/types/dataProvider";

export interface DayTotal {
  amount: number;
  currency: string;
}

/**
 * What came in minus what went out, per day ("yyyy-MM-dd"). Transfers are left
 * out, as in every other total; a day with nothing else has no total. A day in
 * one currency keeps it, a mixed day is converted to the display currency.
 */
export function dayTotals(
  transactions: Pick<
    Transaction,
    "date" | "amount" | "category" | "currency" | "account"
  >[],
  currencyFor: (
    transaction: Pick<Transaction, "account" | "currency">,
  ) => string,
  convert: (amount: number, from: string, to: string) => number,
  displayCurrency: string,
): Map<string, DayTotal> {
  const days = new Map<string, Map<string, number>>();
  for (const transaction of transactions) {
    if (!countsAsSpendingOrIncome(transaction)) continue;
    const day = transaction.date.slice(0, 10);
    const currency = currencyFor(transaction);
    const sums = days.get(day) ?? new Map<string, number>();
    sums.set(currency, (sums.get(currency) ?? 0) + transaction.amount);
    days.set(day, sums);
  }
  return new Map(
    [...days].map(([day, sums]) => {
      const currency = sums.size === 1 ? [...sums.keys()][0] : displayCurrency;
      const amount = [...sums].reduce(
        (total, [from, sum]) =>
          total + (from === currency ? sum : convert(sum, from, currency)),
        0,
      );
      // Adding cents leaves tiny remainders, and "-0.00" when they cancel.
      return [day, { currency, amount: Math.round(amount * 100) / 100 || 0 }];
    }),
  );
}
