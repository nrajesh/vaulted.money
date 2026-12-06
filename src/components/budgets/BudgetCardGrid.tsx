import { useTranslation } from "react-i18next";
import { Budget } from "../../types/budgets";
import { Transaction } from "@/data/finance-data";
import { BudgetCard } from "./BudgetCard";
import { Skeleton } from "@/components/ui/skeleton";

interface BudgetCardGridProps {
  budgets: Budget[];
  isLoading: boolean;
  onEdit: (budget: Budget) => void;
  onDelete: (budgetId: string) => void;
  transactions?: Transaction[];
  selectedBudgetIds?: Set<string>;
  onToggleSelection?: (budgetId: string) => void;
}

/**
 * Every budget in the list, in one grid. The list used to show three per page,
 * which hid most budgets, including ones that "Select All" then deleted.
 * Nothing is hidden now, so what is selected is what is on the page.
 */
export function BudgetCardGrid({
  budgets,
  isLoading,
  onEdit,
  onDelete,
  transactions = [],
  selectedBudgetIds,
  onToggleSelection,
}: BudgetCardGridProps) {
  const { t } = useTranslation();

  // While budgets are being selected the cards cannot swipe.
  const selectionActive = (selectedBudgetIds?.size ?? 0) > 0;

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (budgets.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed rounded-lg">
        <h3 className="text-lg font-medium">
          {t("budgets.page.empty", { defaultValue: "No budgets found" })}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t("budgets.page.emptyHint", {
            defaultValue: "Get started by creating your first budget.",
          })}
        </p>
      </div>
    );
  }

  return (
    // items-start: a card with a long name or a note is taller than its
    // neighbours; stretching them all to match left empty space in the rest.
    <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
      {budgets.map((budget) => (
        <BudgetCard
          key={budget.id}
          budget={budget}
          onEdit={onEdit}
          onDelete={onDelete}
          transactions={transactions}
          isSelected={selectedBudgetIds?.has(budget.id)}
          onToggleSelection={onToggleSelection}
          selectionActive={selectionActive}
        />
      ))}
    </div>
  );
}
