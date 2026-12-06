import { useTranslation } from "react-i18next";
import { useTransactionFilters } from "@/hooks/transactions/useTransactionFilters";
import { formatPeriod } from "@/utils/periodLabel";

interface PeriodNoteProps {
  /** A second sentence, already translated (for example what is projected). */
  extra?: string;
  className?: string;
}

/**
 * Says which dates the totals on a screen cover and that transfers between the
 * user's own accounts are left out, so Overview, Reports and Charts can be
 * compared like for like.
 */
export const PeriodNote = ({ extra, className }: PeriodNoteProps) => {
  const { t, i18n } = useTranslation();
  const { dateRange } = useTransactionFilters();
  const period =
    formatPeriod(dateRange, i18n.language) ??
    t("totals.allDates", { defaultValue: "All dates" });

  return (
    <p
      className={className ?? "text-sm text-muted-foreground"}
      data-testid="period-note"
    >
      {t("totals.periodNote", {
        period,
        defaultValue:
          "{{period}} · Transfers between your own accounts are not counted.",
      })}
      {extra ? <span className="block">{extra}</span> : null}
    </p>
  );
};
