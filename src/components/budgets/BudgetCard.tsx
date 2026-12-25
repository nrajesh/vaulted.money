import { useId, useState } from "react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { formatDisplayDate } from "@/utils/dateFormat";
import { Budget } from "../../types/budgets";
import { Transaction } from "@/data/finance-data";
import { Wallet, Store, Tag, Layers } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Edit,
  Trash2,
  Target,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { startOfMonth, endOfMonth, endOfDay, parseISO } from "date-fns";
import { useNavigate } from "react-router-dom";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useGoalProgress } from "@/hooks/useGoalProgress";
import { Checkbox } from "@/components/ui/checkbox";
import { SwipeableCard } from "@/components/cards/SwipeableCard";
import type { CardAction } from "@/components/cards/cardActions";

interface BudgetCardProps {
  budget: Budget;
  onEdit: (budget: Budget) => void;
  onDelete: (budgetId: string) => void;
  isSelected?: boolean;
  onToggleSelection?: (budgetId: string) => void;
  transactions?: Transaction[];
  /** Something is selected (bulk mode): the card does not swipe. */
  selectionActive?: boolean;
  /**
   * Goal cards are tall, so they sit closed (name, amounts and bar) until
   * opened. The grid owns the state so it can offer "Collapse all"; without
   * it the card keeps its own.
   */
  expanded?: boolean;
  onToggleExpanded?: (budgetId: string) => void;
}

function frequencyLabel(
  frequency: string,
  t: (key: string, options: { defaultValue: string }) => string,
) {
  const known = ["Monthly", "Quarterly", "Yearly", "One-time"];
  return known.includes(frequency)
    ? t(`budgets.frequency.${frequency}`, { defaultValue: frequency })
    : frequency;
}

export function BudgetCard({
  budget,
  onEdit,
  onDelete,
  isSelected = false,
  onToggleSelection,
  transactions = [],
  selectionActive = false,
  expanded,
  onToggleExpanded,
}: BudgetCardProps) {
  const { accounts } = useTransactions();
  const { t, i18n } = useTranslation();
  // Phones show the frequency only; a tap on it reveals the dates and scope.
  const [showWhen, setShowWhen] = useState(false);
  const [ownExpanded, setOwnExpanded] = useState(false);
  const isExpanded = expanded ?? ownExpanded;
  const toggleExpanded = () =>
    onToggleExpanded
      ? onToggleExpanded(budget.id)
      : setOwnExpanded((open) => !open);
  const navigate = useNavigate();

  // Goal progress (only computed when is_goal)
  const goalProgress = useGoalProgress(budget, transactions, accounts);

  // Scope-aware display name
  const budgetScope = budget.budget_scope || "category";
  const displayName =
    budgetScope !== "category" && budget.budget_scope_name
      ? budget.budget_scope_name
      : budget.category_name;

  const handleTitleClick = () => {
    // 1. Determine Date Range
    let startDate: Date;
    let endDate: Date;

    const now = new Date();
    const freq = budget.frequency as string;

    if (freq === "Monthly" || freq === "1m" || !freq) {
      startDate = startOfMonth(now);
      endDate = endOfMonth(now);
    } else if (freq === "Yearly") {
      startDate = new Date(now.getFullYear(), 0, 1);
      endDate = new Date(now.getFullYear(), 11, 31);
    } else if (freq === "Quarterly") {
      const currentMonth = now.getMonth();
      const startMonth = currentMonth - (currentMonth % 3);
      startDate = new Date(now.getFullYear(), startMonth, 1);
      endDate = new Date(now.getFullYear(), startMonth + 3, 0);
    } else {
      startDate = parseISO(budget.start_date);
      endDate = budget.end_date ? parseISO(budget.end_date) : endOfDay(now);
    }

    // 2. Determine Account Scope
    let filterAccounts: string[] | undefined = undefined;
    if (
      budget.account_scope === "GROUP" &&
      budget.account_scope_values &&
      budget.account_scope_values.length > 0
    ) {
      const allowedTypes = new Set(budget.account_scope_values);
      filterAccounts = accounts
        .filter((a) => a.type && allowedTypes.has(a.type))
        .map((a) => a.name);
    }

    const navState: Record<string, unknown> = {
      dateRange: {
        from: startDate.toISOString(),
        to: endDate.toISOString(),
      },
      filterAccounts: filterAccounts,
    };

    if (budgetScope === "account") {
      navState.filterAccount = budget.budget_scope_name || displayName;
    } else if (budgetScope === "vendor") {
      navState.filterVendor = budget.budget_scope_name || displayName;
    } else if (budgetScope === "sub_category") {
      navState.filterSubCategory = budget.budget_scope_name || displayName;
    } else {
      navState.filterCategory = budget.category_name;
      navState.filterSubCategory = budget.sub_category_name;
    }

    navigate("/transactions", { state: navState });
  };

  /*
   * Phone gestures (see SwipeableCard): swipe left reveals Delete, swipe right
   * reveals Edit, and a long press opens a menu with both. They run the same
   * handlers as the inline buttons, so Delete still asks for confirmation on
   * the Budgets page. Revealing a button never runs it.
   */
  const editAction: CardAction = {
    id: "edit",
    label: t("management.actions.edit", { defaultValue: "Edit" }),
    ariaLabel: t("management.actions.editNamed", {
      name: budget.category_name,
      defaultValue: "Edit {{name}}",
    }),
    icon: Edit,
    onSelect: () => onEdit(budget),
  };
  const deleteAction: CardAction = {
    id: "delete",
    label: t("management.actions.delete", { defaultValue: "Delete" }),
    ariaLabel: t("management.actions.deleteNamed", {
      name: budget.category_name,
      defaultValue: "Delete {{name}}",
    }),
    icon: Trash2,
    destructive: true,
    onSelect: () => onDelete(budget.id),
  };
  const withGestures = (card: React.ReactNode) => (
    <SwipeableCard
      // The card's own corners; the sliding layer is the page colour, which
      // the translucent card sits on, so the card looks the same as before.
      className="rounded-lg"
      // Fill the grid cell so cards in a row keep equal heights.
      contentClassName="h-full"
      leftAction={deleteAction}
      rightAction={editAction}
      menuActions={[editAction, deleteAction]}
      disabled={selectionActive}
    >
      {card}
    </SwipeableCard>
  );

  // Render Goal Card
  if (budget.is_goal) {
    return withGestures(
      <GoalCard
        budget={budget}
        goalProgress={goalProgress}
        onEdit={onEdit}
        onDelete={onDelete}
        onTitleClick={handleTitleClick}
        isSelected={isSelected}
        onToggleSelection={onToggleSelection}
        expanded={isExpanded}
        onToggleExpanded={toggleExpanded}
      />,
    );
  }

  // Render standard Spending Budget Card
  const rawPercentage =
    budget.target_amount > 0
      ? (budget.spent_amount / budget.target_amount) * 100
      : 0;
  const isOverBudget = rawPercentage > 100;
  const percentage = Math.min(100, rawPercentage);
  const remaining = budget.target_amount - budget.spent_amount;

  const formattedStartDate = formatDisplayDate(
    budget.start_date,
    i18n.language,
  );
  const formattedEndDate = budget.end_date
    ? formatDisplayDate(budget.end_date, i18n.language)
    : t("budgets.card.ongoing", { defaultValue: "Ongoing" });

  return withGestures(
    <Card
      className={
        isOverBudget
          ? "h-full border-red-500 shadow-lg bg-red-50/30 dark:bg-red-950/20 relative"
          : "h-full bg-indigo-50/40 dark:bg-slate-900/40 border-indigo-100 dark:border-slate-800 relative"
      }
    >
      {onToggleSelection && (
        <div className="absolute top-4 right-4 z-50">
          <Checkbox
            checked={isSelected}
            aria-label={t("budgets.card.select", {
              name: budget.category_name,
              defaultValue: "Select budget {{name}}",
            })}
            onCheckedChange={() =>
              onToggleSelection && onToggleSelection(budget.id)
            }
            className="h-5 w-5 border-2 border-indigo-600 data-[state=checked]:bg-indigo-600 data-[state=checked]:text-white"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
      <CardHeader className="p-4 pb-2 pr-12">
        <CardTitle
          className="flex items-baseline gap-2 text-lg cursor-pointer hover:underline hover:text-primary transition-colors text-slate-900 dark:text-slate-50"
          onClick={handleTitleClick}
        >
          {budgetScope === "account" && (
            <Wallet className="h-4 w-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
          )}
          {budgetScope === "vendor" && (
            <Store className="h-4 w-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
          )}
          {budgetScope === "sub_category" && (
            <Layers className="h-4 w-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
          )}
          {budgetScope === "category" && !budget.sub_category_name && (
            <Tag className="h-4 w-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
          )}
          {displayName}
          {budgetScope === "category" && budget.sub_category_name && (
            <span className="text-base font-normal text-slate-500 dark:text-slate-400">
              {">"} {budget.sub_category_name}
            </span>
          )}
        </CardTitle>
        <CardDescription className="text-slate-600 dark:text-slate-400">
          <button
            type="button"
            className="border-0 bg-transparent p-0 text-left underline decoration-dotted underline-offset-4 sm:cursor-default sm:no-underline"
            aria-expanded={showWhen}
            onClick={() => setShowWhen((shown) => !shown)}
          >
            {frequencyLabel(budget.frequency, t)}
          </button>
          <span className={showWhen ? "inline" : "hidden sm:inline"}>
            {" · "}
            {formattedStartDate} - {formattedEndDate}
          </span>
          <span
            className={`text-xs text-slate-500 dark:text-slate-400 ${showWhen ? "block" : "hidden sm:block"}`}
          >
            {t("budgets.card.scope", {
              scope:
                budget.account_scope === "GROUP"
                  ? budget.account_scope_values?.join(", ") ||
                    t("budgets.card.specificAccounts", {
                      defaultValue: "Specific accounts",
                    })
                  : t("budgets.card.allAccounts", {
                      defaultValue: "All accounts",
                    }),
              defaultValue: "Scope: {{scope}}",
            })}
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 p-4 pt-0">
        <div className="flex flex-wrap justify-between gap-x-3 text-sm font-medium text-slate-700 dark:text-slate-300">
          <span>
            {budget.spent_amount < 0
              ? t("budgets.card.received", {
                  amount: formatCurrency(-budget.spent_amount, budget.currency),
                  defaultValue: "{{amount}} more received than spent",
                })
              : t("budgets.card.spent", {
                  amount: formatCurrency(budget.spent_amount, budget.currency),
                  defaultValue: "Spent: {{amount}}",
                })}
          </span>
          <span>
            {t("budgets.card.target", {
              amount: formatCurrency(budget.target_amount, budget.currency),
              defaultValue: "Target: {{amount}}",
            })}
          </span>
        </div>
        <Progress
          value={percentage}
          className="bg-slate-300/50 dark:bg-slate-700 h-2"
          indicatorClassName={isOverBudget ? "bg-red-500" : "bg-budget-bar"}
        />
        <div className="flex items-center justify-between gap-2 text-sm">
          {remaining >= 0 ? (
            <span className="text-green-700 dark:text-green-400 font-medium">
              {t("budgets.card.remaining", {
                amount: formatCurrency(remaining, budget.currency),
                defaultValue: "{{amount}} remaining",
              })}
            </span>
          ) : (
            <span className="text-red-600 dark:text-red-400 font-medium">
              {t("budgets.card.over", {
                amount: formatCurrency(Math.abs(remaining), budget.currency),
                defaultValue: "{{amount}} over budget",
              })}
            </span>
          )}
          <div className="flex shrink-0">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => onEdit(budget)}
                  aria-label={t("budgets.card.edit", {
                    defaultValue: "Edit budget",
                  })}
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {t("budgets.card.edit", { defaultValue: "Edit budget" })}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-destructive-text hover:bg-destructive/10 hover:text-destructive-text"
                  onClick={() => onDelete(budget.id)}
                  aria-label={t("budgets.card.delete", {
                    defaultValue: "Delete budget",
                  })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {t("budgets.card.delete", { defaultValue: "Delete budget" })}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </CardContent>
    </Card>,
  );
}

// ─── Goal Card Sub-component ─────────────────────────────────────

interface GoalCardProps {
  budget: Budget;
  goalProgress: ReturnType<typeof useGoalProgress>;
  onEdit: (budget: Budget) => void;
  onDelete: (budgetId: string) => void;
  isSelected?: boolean;
  onToggleSelection?: (budgetId: string) => void;
  onTitleClick: () => void;
  expanded: boolean;
  onToggleExpanded: () => void;
}

function GoalCard({
  budget,
  goalProgress,
  onEdit,
  onDelete,
  isSelected = false,
  onToggleSelection,
  onTitleClick,
  expanded,
  onToggleExpanded,
}: GoalCardProps) {
  const { t, i18n } = useTranslation();
  const detailsId = useId();
  const goalName =
    (budget.budget_scope || "category") !== "category" &&
    budget.budget_scope_name
      ? budget.budget_scope_name
      : budget.category_name;
  const {
    accumulatedAmount,
    progressPercentage,
    expectedProgress,
    isOnTrack,
    monthlyContribution,
  } = goalProgress;

  const formattedStartDate = formatDisplayDate(
    budget.start_date,
    i18n.language,
  );
  const formattedTargetDate = budget.target_date
    ? formatDisplayDate(budget.target_date, i18n.language)
    : t("budgets.card.endOfMonth", { defaultValue: "End of month" });

  return (
    <Card className="h-full border-emerald-300 dark:border-emerald-700 shadow-lg bg-gradient-to-br from-emerald-50/60 via-teal-50/40 to-cyan-50/30 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-cyan-950/10 relative">
      {onToggleSelection && (
        <div className="absolute top-4 right-4 z-50">
          <Checkbox
            checked={isSelected}
            aria-label={t("budgets.card.select", {
              name: budget.category_name,
              defaultValue: "Select budget {{name}}",
            })}
            onCheckedChange={() =>
              onToggleSelection && onToggleSelection(budget.id)
            }
            className="h-5 w-5 border-2 border-emerald-600 data-[state=checked]:bg-emerald-600 data-[state=checked]:text-white"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
      <CardHeader className="p-4 pb-2 pr-14">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle
            className="flex min-w-0 flex-1 basis-40 items-center gap-2 cursor-pointer hover:underline hover:text-emerald-600 transition-colors text-emerald-900 dark:text-emerald-100"
            onClick={onTitleClick}
          >
            <Target className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            {(budget.budget_scope || "category") !== "category" &&
            budget.budget_scope_name
              ? budget.budget_scope_name
              : budget.category_name}
            {(budget.budget_scope || "category") === "category" &&
              budget.sub_category_name && (
                <span className="text-lg font-normal text-emerald-700 dark:text-emerald-400">
                  {">"} {budget.sub_category_name}
                </span>
              )}
          </CardTitle>
          {/* On-track / Off-track badge */}
          <div
            className={`flex shrink-0 items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
              isOnTrack
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
            }`}
          >
            {isOnTrack ? (
              <>
                <CheckCircle2 className="h-3 w-3" />
                {t("budgets.card.onTrack", { defaultValue: "On track" })}
              </>
            ) : (
              <>
                <AlertTriangle className="h-3 w-3" />
                {t("budgets.card.offTrack", { defaultValue: "Off track" })}
              </>
            )}
          </div>
        </div>
        <CardDescription className="text-emerald-700 dark:text-emerald-400">
          {t("budgets.card.goal", {
            start: formattedStartDate,
            end: formattedTargetDate,
            defaultValue: "🎯 Goal • {{start}} → {{end}}",
          })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 p-4 pt-0">
        <div className="flex flex-wrap justify-between gap-x-3 text-sm font-medium text-emerald-800 dark:text-emerald-200">
          <span>
            {t("budgets.card.saved", {
              amount: formatCurrency(accumulatedAmount, budget.currency),
              defaultValue: "Saved: {{amount}}",
            })}
          </span>
          <span>
            {t("budgets.card.target", {
              amount: formatCurrency(budget.target_amount, budget.currency),
              defaultValue: "Target: {{amount}}",
            })}
          </span>
        </div>

        {/* Progress bar. Closed, it is just the bar; open, it also shows the
            pacing marker, whose label sits above the bar (the top margin
            holds it, and it is 12px or more). */}
        <div className={cn("relative", expanded && "mt-6")}>
          <Progress
            value={progressPercentage}
            className={cn(
              "bg-emerald-200/50 dark:bg-emerald-900/50",
              expanded ? "h-4" : "h-2",
            )}
            indicatorClassName="bg-gradient-to-r from-emerald-500 to-teal-500"
          />
          {expanded && (
            // Pacing marker: a vertical line showing expected progress.
            <div
              className="absolute top-0 h-full w-0.5 transition-all duration-500"
              style={{ left: `${Math.min(expectedProgress, 100)}%` }}
              title={t("budgets.card.paceTitle", {
                percent: expectedProgress.toFixed(0),
                defaultValue: "Expected pace: {{percent}}% by today",
              })}
            >
              {/* The line is faded; the label is not, so it keeps full contrast. */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-slate-800 opacity-70 dark:bg-white"
              />
              {/* Centred on the marker, but anchored inward near either end so
                  the label never spills out of the card. */}
              <div
                className={cn(
                  "absolute -top-6 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap",
                  expectedProgress < 15
                    ? "left-0"
                    : expectedProgress > 85
                      ? "right-0"
                      : "left-1/2 -translate-x-1/2",
                )}
              >
                {t("budgets.card.pace", {
                  percent: expectedProgress.toFixed(0),
                  defaultValue: "Pace {{percent}}%",
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
            {t("budgets.card.complete", {
              percent: progressPercentage.toFixed(1),
              defaultValue: "{{percent}}% complete",
            })}
          </span>
          <div className="ml-auto flex shrink-0 gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => onEdit(budget)}
                  aria-label={t("budgets.card.edit", {
                    defaultValue: "Edit budget",
                  })}
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {t("budgets.card.edit", { defaultValue: "Edit budget" })}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-destructive-text hover:bg-destructive/10 hover:text-destructive-text"
                  onClick={() => onDelete(budget.id)}
                  aria-label={t("budgets.card.delete", {
                    defaultValue: "Delete budget",
                  })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {t("budgets.card.delete", { defaultValue: "Delete budget" })}
              </TooltipContent>
            </Tooltip>
            {/* A real button (not a gesture), so the card opens and closes by
                keyboard and screen reader as well. */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              aria-expanded={expanded}
              aria-controls={expanded ? detailsId : undefined}
              aria-label={
                expanded
                  ? t("budgets.card.hideDetails", {
                      name: goalName,
                      defaultValue: "Hide details for {{name}}",
                    })
                  : t("budgets.card.showDetails", {
                      name: goalName,
                      defaultValue: "Show details for {{name}}",
                    })
              }
              onClick={onToggleExpanded}
            >
              {expanded ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {expanded && (
          <div id={detailsId} className="space-y-2 text-sm">
            {monthlyContribution !== null && monthlyContribution > 0 && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                {t("budgets.card.perMonthNeeded", {
                  amount: formatCurrency(monthlyContribution, budget.currency),
                  defaultValue: "~{{amount}}/mo needed",
                })}
              </p>
            )}
            {budget.goal_context && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                {t("budgets.card.context", {
                  context: budget.goal_context,
                  defaultValue: "Context: {{context}}",
                })}
              </p>
            )}
            {/* Off track warning */}
            {!isOnTrack && (
              <div className="flex items-center gap-2 rounded-md bg-amber-50 p-2 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                <span>
                  {t("budgets.card.behind", {
                    expected: expectedProgress.toFixed(0),
                    actual: progressPercentage.toFixed(0),
                    defaultValue:
                      "You're behind schedule. Expected {{expected}}% but at {{actual}}%.",
                  })}
                </span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
