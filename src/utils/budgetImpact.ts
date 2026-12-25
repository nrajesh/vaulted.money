import type {
  Account,
  Budget,
  Transaction,
  Vendor,
} from "@/types/dataProvider";
import { parseStoredDate } from "@/lib/utils";
import { calculateBudgetSpent } from "./budgetUtils";

/** A budget for one payee or sub-category says more than one for a category. */
const specificity = (budget: Budget) => {
  if (budget.budget_scope === "account") return 0;
  if (budget.budget_scope === "vendor") return 2;
  if (budget.budget_scope === "sub_category" || budget.sub_category_name)
    return 3;
  return 1;
};

const fullName = (budget: Budget, transaction: Transaction) => {
  if (budget.budget_scope === "sub_category")
    return `${transaction.category} > ${transaction.sub_category}`;
  return budget.sub_category_name
    ? `${budget.category_name} > ${budget.sub_category_name}`
    : budget.category_name;
};

/**
 * The share of a budget's target that this one transaction takes up, or null
 * when no budget counts it. Counting follows the Budgets page exactly.
 */
export function getBudgetImpact(
  transaction: Transaction,
  budgets: Budget[],
  accounts: Account[],
  vendors: Vendor[],
  convertCurrency: (amount: number, from: string, to: string) => number,
): { name: string; percent: number } | null {
  const candidates = budgets
    .filter((budget) => !budget.is_goal && budget.target_amount > 0)
    .sort((a, b) => specificity(b) - specificity(a));

  for (const budget of candidates) {
    const spent = calculateBudgetSpent(
      budget,
      [transaction],
      accounts,
      vendors,
      convertCurrency,
      budget.currency,
      parseStoredDate(transaction.date),
    );
    if (spent !== 0) {
      return {
        name: fullName(budget, transaction),
        percent: (Math.abs(spent) / budget.target_amount) * 100,
      };
    }
  }
  return null;
}
