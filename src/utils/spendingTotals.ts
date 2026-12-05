/**
 * The one rule behind every spending total in the app (Overview, Reports,
 * Charts, Budget status and the Local API): money moved between the user's own
 * accounts is not income and not spending, so transfers are left out.
 *
 * A transaction is a transfer when its category is "Transfer" (any
 * capitalisation or surrounding spaces). Linking two transactions as a
 * transfer pair does not change this on its own: "Keep my categories" in
 * Detect Transfers is a deliberate choice that keeps a leg in its own category
 * in the reports, so the category decides, not the link.
 */
export const TRANSFER_CATEGORY_NAME = "transfer";

export const isTransferCategory = (category?: string | null) =>
  (category ?? "").trim().toLowerCase() === TRANSFER_CATEGORY_NAME;

export const countsAsSpendingOrIncome = (t: { category?: string | null }) =>
  !isTransferCategory(t.category);

/**
 * Income and expenses for a list of transactions, in one currency.
 * Expenses are returned as a positive number.
 */
export function sumIncomeAndExpenses<
  T extends {
    amount: number;
    currency?: string | null;
    category?: string | null;
  },
>(transactions: T[], convert: (amount: number, currency: string) => number) {
  let income = 0;
  let expenses = 0;
  for (const t of transactions) {
    if (!countsAsSpendingOrIncome(t)) continue;
    const amount = convert(t.amount, t.currency || "USD");
    if (amount > 0) income += amount;
    else expenses += Math.abs(amount);
  }
  return { income, expenses, net: income - expenses };
}

/**
 * The currency a transaction was recorded in. The charts convert amounts to
 * the display currency first and keep the original in `source_currency`, so a
 * breakdown by currency still shows where the money came from.
 */
export const sourceCurrency = (t: {
  currency?: string | null;
  source_currency?: string | null;
}) => t.source_currency || t.currency;
