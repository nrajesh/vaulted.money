import { useId } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  TrendingUp,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EditButton } from "@/components/EditButton";
import { useCurrency } from "@/contexts/CurrencyContext";
import { cn } from "@/lib/utils";
import type { Budget } from "@/types/budgets";

export type InsightStatus = "good" | "warning" | "critical";

export interface BudgetInsight {
  budget: Budget;
  spent: number;
  percentage: number;
  status: InsightStatus;
  message: string;
}

interface BudgetInsightCardProps {
  item: BudgetInsight;
  /** Phones: a short row that opens on tap. From 768px the full card shows. */
  compact: boolean;
  expanded: boolean;
  onToggleExpanded: (budgetId: string) => void;
  onEdit: (budget: Budget) => void;
}

const CARD_TONE: Record<InsightStatus, string> = {
  // A tinted border all round, not a coloured bar on one side; the icon and
  // the words also say the status.
  critical:
    "border-red-300 bg-red-50/50 dark:border-red-500/40 dark:bg-red-950/20",
  warning:
    "border-amber-300 bg-amber-50/50 dark:border-amber-500/40 dark:bg-amber-950/20",
  good: "border-emerald-300 bg-emerald-50/50 dark:border-emerald-500/40 dark:bg-emerald-950/20",
};

const BAR_TONE: Record<InsightStatus, string> = {
  critical: "bg-red-100 dark:bg-red-900/20 [&>div]:bg-red-500",
  warning: "bg-yellow-100 dark:bg-yellow-900/20 [&>div]:bg-yellow-500",
  good: "bg-emerald-100 dark:bg-emerald-900/20 [&>div]:bg-emerald-500",
};

const TEXT_TONE: Record<InsightStatus, string> = {
  critical: "text-red-700 dark:text-red-400",
  warning: "text-amber-700 dark:text-amber-400",
  good: "text-emerald-700 dark:text-emerald-400",
};

function StatusIcon({ status }: { status: InsightStatus }) {
  if (status === "critical") {
    return (
      <AlertTriangle
        className="h-5 w-5 text-red-600 dark:text-red-400"
        aria-hidden="true"
      />
    );
  }
  if (status === "warning") {
    return (
      <TrendingUp
        className="h-5 w-5 text-yellow-700 dark:text-yellow-400"
        aria-hidden="true"
      />
    );
  }
  return (
    <CheckCircle2
      className="h-5 w-5 text-emerald-700 dark:text-emerald-400"
      aria-hidden="true"
    />
  );
}

/**
 * One budget on Spending insights.
 *
 * On a phone a closed card is one short row (name, status word, spent and
 * target, bar); the "left" or "over by" line opens beneath it. The status
 * word and the amounts stay visible when it is closed, so nothing important
 * hides behind the tap. From 768px the card is shown whole, as before.
 */
export function BudgetInsightCard({
  item,
  compact,
  expanded,
  onToggleExpanded,
  onEdit,
}: BudgetInsightCardProps) {
  const { t } = useTranslation();
  const { formatCurrency } = useCurrency();
  const detailsId = useId();
  const { budget, status } = item;
  const name = budget.category_name;

  const editButton = (
    <EditButton
      label={t("management.actions.editNamed", {
        name,
        defaultValue: "Edit {{name}}",
      })}
      onEdit={() => onEdit(budget)}
    />
  );

  const progress = (
    <Progress value={item.percentage} className={cn("h-2", BAR_TONE[status])} />
  );

  if (!compact) {
    return (
      <Card
        className={cn(
          "shadow-sm transition hover:shadow-md cursor-pointer group relative overflow-hidden",
          CARD_TONE[status],
        )}
        onClick={() => onEdit(budget)}
      >
        <CardHeader className="pb-2">
          {/* The name wraps (never cut off at Larger text); the status icon
              and the Edit button sit side by side beside it. */}
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="min-w-0 break-words text-lg font-semibold group-hover:text-primary transition-colors">
              {name}
            </CardTitle>
            <div className="-mr-2 -mt-1 flex shrink-0 items-center gap-1">
              <StatusIcon status={status} />
              {editButton}
            </div>
          </div>
          <CardDescription>{budget.frequency} Budget</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>
                  Spent: {formatCurrency(item.spent, budget.currency)}
                </span>
                <span className="text-muted-foreground">
                  of {formatCurrency(budget.target_amount, budget.currency)}
                </span>
              </div>
              {progress}
            </div>
            <p className={cn("text-sm font-semibold", TEXT_TONE[status])}>
              {item.message}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const statusWord =
    status === "critical"
      ? t("pages.insights.status.over", { defaultValue: "Over budget" })
      : status === "warning"
        ? t("pages.insights.status.near", { defaultValue: "Near limit" })
        : t("budgets.card.onTrack", { defaultValue: "On track" });

  return (
    // The whole closed card is the tap target for opening it; the Edit and
    // chevron buttons stop their clicks from reaching it. The chevron is the
    // real control for keyboards and screen readers.
    <Card
      className={cn("shadow-sm relative overflow-hidden", CARD_TONE[status])}
      onClick={() => onToggleExpanded(budget.id)}
      data-testid="insight-card"
    >
      <div className="space-y-1.5 p-3">
        <div className="flex flex-wrap items-start gap-2">
          {/* The name and the status word share one flow: the word follows
              the name when there is room and wraps under it when there is
              not (Larger text, long names, Tamil), so neither is squeezed. */}
          <div className="min-w-[8rem] flex-1 pt-1.5">
            <h3 className="inline break-words text-base font-semibold leading-snug">
              {name}
            </h3>{" "}
            <span
              className={cn(
                "ml-1 inline-flex items-center gap-1 align-middle text-xs font-semibold",
                TEXT_TONE[status],
              )}
            >
              <StatusIcon status={status} />
              <span>{statusWord}</span>
            </span>
          </div>
          <div className="-mr-1 ml-auto flex shrink-0 items-center gap-2">
            {editButton}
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
                      name,
                      defaultValue: "Hide details for {{name}}",
                    })
                  : t("budgets.card.showDetails", {
                      name,
                      defaultValue: "Show details for {{name}}",
                    })
              }
              onClick={(event) => {
                event.stopPropagation();
                onToggleExpanded(budget.id);
              }}
            >
              {expanded ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
          <span className="tabular-nums">
            <span className="whitespace-nowrap">
              Spent: {formatCurrency(item.spent, budget.currency)}
            </span>{" "}
            <span className="whitespace-nowrap text-muted-foreground">
              of {formatCurrency(budget.target_amount, budget.currency)}
            </span>
          </span>
          <span className="text-xs text-muted-foreground">
            {budget.frequency}
          </span>
        </div>
        {progress}
        {expanded && (
          <p
            id={detailsId}
            className={cn("pt-1 text-sm font-semibold", TEXT_TONE[status])}
          >
            {item.message}
          </p>
        )}
      </div>
    </Card>
  );
}
