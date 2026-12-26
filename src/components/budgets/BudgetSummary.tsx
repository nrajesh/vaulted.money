import { useTranslation } from "react-i18next";
import { Budget } from "../../types/budgets";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, budgetDay } from "@/lib/utils";
import { differenceInDays, differenceInMonths } from "date-fns";

interface BudgetSummaryProps {
  budgets: Budget[];
  isLoading: boolean;
}

export function BudgetSummary({ budgets, isLoading }: BudgetSummaryProps) {
  const { t } = useTranslation();
  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  }

  if (budgets.length === 0) {
    return null;
  }

  const now = new Date();

  const normalizedValues = budgets.map((budget) => {
    let normalizedTarget = 0;
    let normalizedSpent = 0;
    const startDate = budgetDay(budget.start_date);

    // Normalize Target Amount to a monthly value
    switch (budget.frequency) {
      case "Monthly":
        normalizedTarget = budget.target_amount;
        break;
      case "Quarterly":
        normalizedTarget = budget.target_amount / 3;
        break;
      case "Yearly":
        normalizedTarget = budget.target_amount / 12;
        break;
      case "One-time": {
        const endDate = budget.end_date ? budgetDay(budget.end_date) : now;
        const durationInDays = differenceInDays(endDate, startDate) + 1;
        const durationInMonths = Math.max(1, durationInDays / 30.44); // Avg days in a month
        normalizedTarget = budget.target_amount / durationInMonths;
        break;
      }
    }

    // Normalize Spent Amount to a monthly average based on elapsed time
    if (budget.spent_amount > 0 && now >= startDate) {
      const monthsElapsed = differenceInMonths(now, startDate) + 1;
      normalizedSpent = budget.spent_amount / Math.max(1, monthsElapsed);
    }

    return { normalizedTarget, normalizedSpent };
  });

  const totalTarget = normalizedValues.reduce(
    (sum, b) => sum + b.normalizedTarget,
    0,
  );
  const totalSpent = normalizedValues.reduce(
    (sum, b) => sum + b.normalizedSpent,
    0,
  );
  const currency = budgets[0]?.currency || "USD";

  const remaining = totalTarget - totalSpent;
  const remainingColor =
    remaining >= 0 ? "text-green-700 dark:text-green-400" : "text-red-600";

  return (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-3 md:gap-4">
      <SummaryTile
        title={t("budgets.summary.avgBudget", {
          defaultValue: "Avg. monthly budget",
        })}
        amount={formatCurrency(totalTarget, currency)}
        hint={t("budgets.summary.avgBudgetHint", {
          defaultValue: "Normalized across all budgets",
        })}
      />
      <SummaryTile
        title={t("budgets.summary.avgSpent", {
          defaultValue: "Avg. monthly spent",
        })}
        amount={formatCurrency(totalSpent, currency)}
        hint={t("budgets.summary.avgSpentHint", {
          defaultValue: "Based on spending to date",
        })}
      />
      <SummaryTile
        title={t("budgets.summary.avgRemaining", {
          defaultValue: "Avg. monthly remaining",
        })}
        amount={formatCurrency(remaining, currency)}
        amountClassName={remainingColor}
        hint={
          remaining >= 0
            ? t("budgets.summary.under", {
                defaultValue: "Under monthly average",
              })
            : t("budgets.summary.over", {
                defaultValue: "Over monthly average",
              })
        }
      />
    </div>
  );
}

/**
 * One budget figure. On a phone the three figures stack as rows (label on the
 * left, amount on the right), so an amount is never squeezed into a third of
 * the screen and split mid-number at Larger text. From md up they are three
 * tiles with the hint underneath.
 */
function SummaryTile({
  title,
  amount,
  hint,
  amountClassName = "text-slate-900 dark:text-slate-100",
}: {
  title: string;
  amount: string;
  hint: string;
  amountClassName?: string;
}) {
  return (
    <Card className="flex items-center justify-between gap-3 border-indigo-100 bg-indigo-50/40 p-3 dark:border-slate-800 dark:bg-slate-900/40 md:block md:p-0">
      <CardHeader className="min-w-0 p-0 md:p-6 md:pb-2">
        <CardTitle
          as="h2"
          className="break-words text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="shrink-0 p-0 md:p-6 md:pt-0">
        <div
          className={`whitespace-nowrap text-right text-lg font-bold tabular-nums md:text-left md:text-xl lg:text-2xl ${amountClassName}`}
        >
          {amount}
        </div>
        <p className="hidden text-xs text-slate-600 dark:text-slate-400 md:block">
          {hint}
        </p>
      </CardContent>
    </Card>
  );
}
