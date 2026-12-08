import { useCallback, useState } from "react";
import { ChevronsUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Budget } from "../../types/budgets";
import { Transaction } from "@/data/finance-data";
import { BudgetCard } from "./BudgetCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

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
 *
 * Savings goal cards are the tall ones. They sit closed (name, amounts and
 * bar, about the height of a spending card) so a row of cards stays level;
 * each opens by its own button and "Collapse all" closes them together.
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
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const toggleExpanded = useCallback((budgetId: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(budgetId)) next.delete(budgetId);
      else next.add(budgetId);
      return next;
    });
  }, []);
  // Only goals open; a deleted goal's id may linger in the set, so count
  // against the budgets on the page.
  const openCount = budgets.filter((b) => expandedIds.has(b.id)).length;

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
    <div className="space-y-3">
      {openCount > 0 && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setExpandedIds(new Set())}
          >
            <ChevronsUp className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {t("budgets.page.collapseAll", { defaultValue: "Collapse all" })}
          </Button>
        </div>
      )}
      {/* items-start: a card that is open (or has a long name or a note) is
          taller than its neighbours; stretching them all to match left empty
          space in the rest. Closed, the cards are level, so nothing is left
          over under the short ones. grid-cols-1 is minmax(0, 1fr): the
          default column grew to the widest content and cut off the right side
          of every card at Larger text on a 360px phone (seen in Tamil). */}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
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
            expanded={expandedIds.has(budget.id)}
            onToggleExpanded={toggleExpanded}
          />
        ))}
      </div>
    </div>
  );
}
