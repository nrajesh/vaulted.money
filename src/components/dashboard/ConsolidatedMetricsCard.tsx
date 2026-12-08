import { Wallet, TrendingUp, TrendingDown } from "lucide-react";
import { useTranslation } from "react-i18next";

interface ConsolidatedMetricsCardProps {
  netWorth: string;
  /** Label for the first figure when it is not a net worth. */
  netLabel?: string;
  income: string;
  expenses: string;
  /** The dates the figures cover. Defaults to the current month. */
  period?: string;
  /** A line under the figures, such as what is left out of them. */
  note?: string;
}

export const ConsolidatedMetricsCard = ({
  netWorth,
  netLabel,
  income,
  expenses,
  period,
  note,
}: ConsolidatedMetricsCardProps) => {
  const { t, i18n } = useTranslation();
  // Intl follows the app language; date-fns would always print English.
  // The page title already says "Overview", so this heading is only the
  // period. Spanish and Dutch write months in lower case; start with a capital.
  const monthName = new Intl.DateTimeFormat(i18n.language, {
    month: "long",
    year: "numeric",
  }).format(new Date());
  const month =
    period ??
    monthName.charAt(0).toLocaleUpperCase(i18n.language) + monthName.slice(1);
  return (
    <div className="bg-white dark:bg-slate-900/50 backdrop-blur-xl rounded-2xl p-4 md:p-6 shadow-sm border border-slate-100 dark:border-slate-800">
      <h2 className="app-muted-label text-sm font-semibold mb-2 md:mb-6">
        {t("dashboard.overview.title", {
          month,
          defaultValue: "{{month}}",
        })}
      </h2>

      {/* One card, three rows on a phone (label left, figure right, 44px
          each); three columns from md up. The figure wraps under its label at
          Larger text rather than being cut off. */}
      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-0 md:gap-8 md:divide-x divide-slate-100 dark:divide-slate-800"
        data-testid="overview-figures"
      >
        {/* Net Worth */}
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 md:min-h-0 md:flex-col md:items-start md:justify-start md:gap-2">
          <div className="flex items-center gap-2 app-muted-label">
            <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded text-blue-600 dark:text-blue-400">
              <Wallet className="w-3.5 h-3.5" />
            </div>
            {netLabel ??
              t("dashboard.overview.netWorth", { defaultValue: "Net worth" })}
          </div>
          <div className="whitespace-nowrap text-xl font-bold tabular-nums text-slate-900 dark:text-white md:text-2xl">
            {netWorth}
          </div>
        </div>

        {/* Income */}
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 md:min-h-0 md:flex-col md:items-start md:justify-start md:gap-2 md:pl-8">
          <div className="flex items-center gap-2 app-muted-label">
            <div className="p-1.5 bg-emerald-100 dark:bg-emerald-900/30 rounded text-emerald-700 dark:text-emerald-400">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
            {t("dashboard.overview.income", { defaultValue: "Income" })}
          </div>
          <div className="whitespace-nowrap text-xl font-bold tabular-nums text-slate-900 dark:text-white md:text-2xl">
            {income}
          </div>
        </div>

        {/* Expenses */}
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 md:min-h-0 md:flex-col md:items-start md:justify-start md:gap-2 md:pl-8">
          <div className="flex items-center gap-2 app-muted-label">
            <div className="p-1.5 bg-rose-100 dark:bg-rose-900/30 rounded text-rose-600 dark:text-rose-400">
              <TrendingDown className="w-3.5 h-3.5" />
            </div>
            {t("dashboard.overview.expenses", { defaultValue: "Expenses" })}
          </div>
          <div className="whitespace-nowrap text-xl font-bold tabular-nums text-slate-900 dark:text-white md:text-2xl">
            {expenses}
          </div>
        </div>
      </div>
      {note && (
        <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 md:mt-6">
          {note}
        </p>
      )}
    </div>
  );
};
