import { ArrowUpRight, ArrowDownRight, TrendingUp } from "lucide-react";
import { useFinancialRunway } from "@/hooks/dashboard/useFinancialRunway";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useTranslation } from "react-i18next";

export const RunwayCard = () => {
  const {
    runwayMonths,
    isInfinite,
    netCashFlow,
    monthlyFixed,
    monthlyDiscretionary,
    totalSavings,
  } = useFinancialRunway();

  const { formatCurrency } = useCurrency();
  const { t } = useTranslation();

  const formatDuration = (months: number) => {
    if (months < 1)
      return t("dashboard.runway.lessThanMonth", { defaultValue: "< 1 month" });
    const years = Math.floor(months / 12);
    const remainingMonths = Math.floor(months % 12);
    const monthsLabel = (count: number) =>
      t("dashboard.runway.month", { count, defaultValue: "{{count}} months" });

    if (years > 0) {
      const yearsLabel = t("dashboard.runway.year", {
        count: years,
        defaultValue: "{{count}} years",
      });
      return remainingMonths > 0
        ? `${yearsLabel} ${monthsLabel(remainingMonths)}`
        : yearsLabel;
    }
    return monthsLabel(Math.floor(months));
  };

  const burnRate = Math.abs(netCashFlow);
  // A surplus is shown as money saved each month, which "runway" would hide.
  const cardTitle = isInfinite
    ? t("dashboard.runway.titleSaving", { defaultValue: "Saved per month" })
    : t("dashboard.runway.title", { defaultValue: "Financial runway" });

  return (
    <div className="bg-white dark:bg-slate-900/50 backdrop-blur-xl rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 relative overflow-hidden group hover:shadow-md transition-all duration-300">
      {/* Background Gradient */}
      <div
        className={`absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity duration-500 bg-gradient-to-br ${isInfinite ? "from-emerald-500 to-teal-500" : runwayMonths < 3 ? "from-rose-500 to-orange-500" : "from-blue-500 to-indigo-500"}`}
      />

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="app-muted-label text-sm font-semibold">
              {cardTitle}
            </h2>
            {/* Averages and net worth cover the whole ledger, so the filter
                chips above never change this card. Say so. */}
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {t("dashboard.filtersNote", {
                defaultValue: "Not changed by the filters above.",
              })}
            </p>
          </div>
          <div
            className={`p-2 rounded-full ${isInfinite ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : runwayMonths < 3 ? "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" : "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"}`}
          >
            {isInfinite ? (
              <TrendingUp className="w-5 h-5" />
            ) : runwayMonths < 3 ? (
              <ArrowDownRight className="w-5 h-5" />
            ) : (
              <ArrowUpRight className="w-5 h-5" />
            )}
          </div>
        </div>

        <div className="mt-2">
          <div className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            {isInfinite
              ? // Earning more than is spent: show how much is left over each
                // month instead of an endless runway.
                t("dashboard.runway.perMonth", {
                  amount: formatCurrency(netCashFlow),
                  defaultValue: "+{{amount}} / month",
                })
              : formatDuration(runwayMonths)}
          </div>
          {/* Nothing to say when money is coming in faster than it goes out:
              the figure above already shows it, so no cheerful sentence. */}
          {!isInfinite && (
            <p
              className={`mt-1 text-sm font-medium ${runwayMonths < 6 ? "text-amber-700 dark:text-amber-400" : "text-slate-500 dark:text-slate-400"}`}
            >
              {t("dashboard.runway.burn", {
                amount: formatCurrency(burnRate),
                defaultValue: "Savings cover {{amount}}/mo burn",
              })}
            </p>
          )}
        </div>

        {/* Breakdown Progress Bar or Mini Stats */}
        <div className="mt-6 space-y-3">
          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {t("dashboard.runway.monthlyStats", {
                defaultValue: "Monthly stats",
              })}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t("dashboard.runway.fixedCost", {
                  defaultValue: "Fixed cost",
                })}
              </div>
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                {formatCurrency(Math.abs(monthlyFixed.expenses))}
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t("dashboard.runway.avgSpending", {
                  defaultValue: "Avg spending",
                })}
              </div>
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                {formatCurrency(Math.abs(monthlyDiscretionary.expenses))}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t("dashboard.runway.netWorth", {
                defaultValue: "Net worth",
              })}
            </span>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
              {formatCurrency(totalSavings)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
