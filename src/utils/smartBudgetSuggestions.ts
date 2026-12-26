import { formatDateToYYYYMMDD } from "@/lib/utils";
export interface SuggestionTransaction {
  amount: number;
  date: string;
  account: string;
  currency?: string;
  category: string;
  sub_category?: string | null;
  is_projected?: boolean;
}

export interface BudgetSuggestion {
  category: string;
  subCategory?: string;
  /**
   * A typical month's spend in the ledger's currency: the median of the
   * window's monthly totals (a month with no spending counts as 0).
   */
  typicalSpend: number;
  /** The same total divided by the months, for comparison; one-off buys raise it. */
  averageSpend: number;
  transactionCount: number;
  proposedAmount: number;
}

/** How many whole months back to look, or "all" for everything on record. */
export type SuggestionPeriod = 1 | 3 | 6 | 12 | "all";

export interface SuggestionOptions {
  period: SuggestionPeriod;
  now?: Date;
  /** Converts an amount to the ledger's currency. */
  toLedgerCurrency: (
    amount: number,
    account: string,
    currency?: string,
  ) => number;
  limit?: number;
  /** Leave out a category that needs no suggestion, e.g. it has a budget. */
  isExcluded?: (category: string, subCategory?: string) => boolean;
}

/** A budget as far as hiding a suggestion is concerned. */
export interface ExistingBudget {
  category_name: string;
  sub_category_name?: string | null;
  frequency?: string;
  budget_scope?: string | null;
  is_goal?: boolean;
  is_active?: boolean;
  end_date?: string | null;
}

/**
 * Whether a running monthly budget already covers this category and
 * sub-category, so suggesting it again would only offer a duplicate.
 * Savings goals, switched-off budgets and ended budgets do not count.
 */
export function hasActiveMonthlyBudget(
  budgets: ExistingBudget[],
  category: string,
  subCategory?: string,
  now: Date = new Date(),
): boolean {
  const today = formatDateToYYYYMMDD(now);
  return budgets.some(
    (budget) =>
      budget.category_name === category &&
      (budget.sub_category_name ?? null) === (subCategory ?? null) &&
      // "1m" is how the budget form spells a monthly budget too.
      (budget.frequency === "Monthly" || budget.frequency === "1m") &&
      // A vendor or account budget that shares the name is a different thing.
      (!budget.budget_scope || budget.budget_scope === "category") &&
      !budget.is_goal &&
      budget.is_active !== false &&
      (!budget.end_date || budget.end_date.slice(0, 10) >= today),
  );
}

const monthIndex = (date: Date) => date.getFullYear() * 12 + date.getMonth();

/**
 * The calendar month a stored date names. A date-only or UTC-midnight value
 * is read from its text, not through a time zone, so a transaction saved on
 * the 1st never slips into the month before.
 */
const monthOfStoredDate = (value: string): number => {
  const match = /^(\d{4})-(\d{2})/.exec(value);
  return match
    ? Number(match[1]) * 12 + Number(match[2]) - 1
    : monthIndex(new Date(value));
};

/**
 * Monthly budget suggestions from past spending.
 *
 * - Only whole months before the current one count, so a half-finished month
 *   does not drag the average down.
 * - Every amount is converted to the ledger's currency first; adding rupees
 *   to euros inflated the figures.
 * - Spending is net of refunds (money out minus money back in), and a group
 *   that came out even or positive is not suggested. Income and transfers
 *   are left out.
 * - The proposal is the median of the monthly totals, with empty months
 *   counted as 0, so one big purchase (a new phone) or a lone expensive month
 *   does not set the monthly budget, and an occasional cost is not mistaken
 *   for a monthly one. The plain average is returned beside it.
 * - The ones with the most transactions come first.
 */
export function buildBudgetSuggestions(
  transactions: SuggestionTransaction[],
  options: SuggestionOptions,
): BudgetSuggestion[] {
  const now = options.now ?? new Date();
  const thisMonth = monthIndex(now);
  const real = transactions.filter(
    (t) =>
      !t.is_projected &&
      t.category &&
      !["income", "transfer"].includes(t.category.trim().toLowerCase()),
  );

  // The window: the last N whole months, or from the first month on record.
  const dated = real
    .map((t) => ({ t, month: monthOfStoredDate(t.date) }))
    .filter(({ month }) => !Number.isNaN(month) && month < thisMonth);
  if (dated.length === 0) return [];
  const firstMonth =
    options.period === "all"
      ? Math.min(...dated.map(({ month }) => month))
      : thisMonth - options.period;
  const monthCount = thisMonth - firstMonth;

  const groups = new Map<
    string,
    {
      net: number;
      count: number;
      category: string;
      sub?: string;
      byMonth: Map<number, number>;
    }
  >();
  for (const { t, month } of dated) {
    if (month < firstMonth) continue;
    const sub = t.sub_category || undefined;
    const key = sub ? `${t.category} > ${sub}` : t.category;
    const group = groups.get(key) ?? {
      net: 0,
      count: 0,
      category: t.category,
      sub,
      byMonth: new Map<number, number>(),
    };
    // Money out is negative; keep it as spending, and let refunds reduce it.
    const spent = -options.toLedgerCurrency(t.amount, t.account, t.currency);
    group.net += spent;
    group.byMonth.set(month, (group.byMonth.get(month) ?? 0) + spent);
    group.count += 1;
    groups.set(key, group);
  }

  const median = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2
      ? sorted[middle]
      : (sorted[middle - 1] + sorted[middle]) / 2;
  };

  return Array.from(groups.values())
    .filter((group) => group.net > 0)
    .filter((group) => !options.isExcluded?.(group.category, group.sub))
    .map((group) => {
      // Every month of the window, so quiet months pull the median down.
      const monthly = Array.from({ length: monthCount }, (_, index) =>
        Math.max(0, group.byMonth.get(firstMonth + index) ?? 0),
      );
      const typical = median(monthly);
      return {
        category: group.category,
        subCategory: group.sub,
        typicalSpend: typical,
        averageSpend: group.net / monthCount,
        transactionCount: group.count,
        proposedAmount: Math.max(1, Math.ceil(typical)),
      };
    })
    .sort((a, b) => b.transactionCount - a.transactionCount)
    .slice(0, options.limit ?? 10);
}
