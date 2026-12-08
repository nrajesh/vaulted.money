import { useMemo } from "react";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { calculateBudgetSpent } from "@/utils/budgetUtils";
import { Account } from "@/types/dataProvider";
import { useEffect, useState } from "react";
import { Budget } from "@/types/budgets";

/** One budget's use of its own limit, for the "closest to its limit" rows. */
export interface BudgetUse {
  id: string;
  name: string;
  /** Spent over target, in percent; may pass 100. */
  percent: number;
}

export const useBudgetStatus = () => {
  const { transactions, accounts, vendors } = useTransactions();
  const { convertBetweenCurrencies, selectedCurrency } = useCurrency();
  const { activeLedger } = useLedger();
  const dataProvider = useDataProvider();

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch budgets
  useEffect(() => {
    const fetchBudgets = async () => {
      if (!activeLedger?.id) return;
      setIsLoading(true);
      try {
        const data = await dataProvider.getBudgetsWithSpending(activeLedger.id);
        setBudgets(data || []);
      } catch (e) {
        console.error("Failed to fetch budgets for status", e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchBudgets();
  }, [activeLedger?.id, dataProvider]);

  const budgetStats = useMemo(() => {
    if (!budgets.length)
      return {
        totalBudget: 0,
        totalSpent: 0,
        percentage: 0,
        hasBudgets: false,
        topBudgets: [] as BudgetUse[],
      };

    // Filter active and spending budgets (ignore goals for now?)
    // Usually "Budget Status" implies spending limits.
    const spendingBudgets = budgets.filter(
      (b) => !b.is_goal && b.is_active !== false,
    );

    if (!spendingBudgets.length)
      return {
        totalBudget: 0,
        totalSpent: 0,
        percentage: 0,
        hasBudgets: false,
        topBudgets: [] as BudgetUse[],
      };

    const adaptedAccounts = accounts.map((a) => ({
      ...a,
      currency: a.currency || "USD",
      type: a.type || "Other",
      starting_balance: a.starting_balance || 0,
      user_id: "",
      remarks: a.remarks || "",
      created_at: a.created_at || new Date().toISOString(),
    })) as unknown as Account[];

    let totalBudget = 0;
    let totalSpent = 0;
    const uses: BudgetUse[] = [];

    spendingBudgets.forEach((budget) => {
      // Calculate spent for this budget
      const spentNative = calculateBudgetSpent(
        budget,
        transactions,
        adaptedAccounts,
        vendors,
        convertBetweenCurrencies,
        budget.currency,
      );

      // Convert both target and spent to selected currency
      const budgetAmount = convertBetweenCurrencies(
        budget.target_amount,
        budget.currency,
        selectedCurrency || "USD",
      );
      const spentAmount = convertBetweenCurrencies(
        spentNative,
        budget.currency,
        selectedCurrency || "USD",
      );

      totalBudget += budgetAmount;
      // A budget in net credit (refunds or income in its category) must not
      // cancel out another budget's real overspending in this total.
      totalSpent += Math.max(0, spentAmount);

      if (budgetAmount > 0) {
        const scoped =
          (budget.budget_scope || "category") !== "category" &&
          budget.budget_scope_name;
        uses.push({
          id: budget.id,
          name: scoped
            ? String(budget.budget_scope_name)
            : budget.category_name,
          percent: (Math.max(0, spentAmount) / budgetAmount) * 100,
        });
      }
    });

    const percentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

    return {
      totalBudget,
      totalSpent,
      percentage,
      hasBudgets: true,
      // The two budgets nearest (or furthest past) their limit.
      topBudgets: uses.sort((a, b) => b.percent - a.percent).slice(0, 2),
    };
  }, [
    budgets,
    transactions,
    accounts,
    vendors,
    convertBetweenCurrencies,
    selectedCurrency,
  ]);

  return { ...budgetStats, isLoading };
};
