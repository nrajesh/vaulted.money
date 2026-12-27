import { categoryPathLabel } from "@/utils/categoryPath";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/contexts/CurrencyContext";
import { formatDisplayDate } from "@/utils/dateFormat";
import type { ChangeRow, ChangeValues } from "@/types/changeHistory";

const PAGE_SIZE = 100;

const label = (values?: ChangeValues) =>
  categoryPathLabel(values?.category || "", values?.sub_category || "") || "-";

/** The transactions of one run, with what changed on each. */
export const ChangeRowList = ({
  rows,
  onOpen,
  onUndo,
}: {
  rows: ChangeRow[];
  onOpen?: (transactionId: string) => void;
  onUndo?: (transactionId: string) => void;
}) => {
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const [shown, setShown] = React.useState(PAGE_SIZE);

  const change = (row: ChangeRow) => {
    if (row.kind === "added") {
      return t("changeHistory.added", { defaultValue: "Added" });
    }
    if (row.kind === "removed") {
      return t("changeHistory.deleted", { defaultValue: "Deleted" });
    }
    return `${label(row.before)} → ${label(row.after)}`;
  };
  const source = (row: ChangeRow) =>
    row.source === "ai"
      ? t("changeHistory.fromAi", { defaultValue: "From AI" })
      : row.source === "history"
        ? t("changeHistory.fromHistory", { defaultValue: "From your history" })
        : null;

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {rows.slice(0, shown).map((row) => (
          <li
            key={row.transaction_id}
            className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-3"
          >
            <button
              type="button"
              disabled={!onOpen}
              onClick={() => onOpen?.(row.transaction_id)}
              className="min-w-[8rem] flex-1 border-0 bg-transparent p-0 text-left"
            >
              <span className="flex flex-wrap justify-between gap-x-3">
                <span className="font-medium break-words">{row.vendor}</span>
                <span>{formatCurrency(row.amount, row.currency)}</span>
              </span>
              <span className="block text-sm text-muted-foreground break-words">
                {[formatDisplayDate(row.date, i18n.language), row.account]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <span className="block text-sm break-words">{change(row)}</span>
              {source(row) && (
                <span className="block text-xs text-muted-foreground">
                  {source(row)}
                </span>
              )}
            </button>
            {row.undone ? (
              <span className="text-sm text-muted-foreground">
                {t("changeHistory.undone", { defaultValue: "Undone" })}
              </span>
            ) : (
              onUndo && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onUndo(row.transaction_id)}
                >
                  {t("changeHistory.undo", { defaultValue: "Undo" })}
                </Button>
              )
            )}
          </li>
        ))}
      </ul>
      {rows.length > shown && (
        <Button variant="outline" onClick={() => setShown(shown + PAGE_SIZE)}>
          {t("changeHistory.showMore", { defaultValue: "Show more" })}
        </Button>
      )}
    </div>
  );
};
