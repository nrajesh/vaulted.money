"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { ThemedCard, ThemedCardContent } from "@/components/ThemedCard";
import { type Transaction } from "@/data/finance-data";
import {
  formatPeriodLabel,
  useAnalyticsPeriod,
} from "@/hooks/useAnalyticsPeriod";
import { useSwipeNavigation } from "@/hooks/useSwipeNavigation";
import { SpendingSummaryHeader } from "./SpendingSummaryHeader";
import { SpendingLineChart } from "./SpendingLineChart";
import { SpendingBarChart } from "./SpendingBarChart";
import { SpendingPieChart, type EntityType } from "./SpendingPieChart";
import { PeriodSelector } from "./PeriodSelector";
import { EntityBreakdownTable } from "./EntityBreakdownTable";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCurrency } from "@/contexts/CurrencyContext";

type ChartMode = "line" | "bar" | "pie";

interface AnalyticsChartViewProps {
  transactions: Transaction[];
  /** Date range chosen in the filter bar; the chart follows it. */
  filterDateRange?: { from?: Date; to?: Date };
}

export function AnalyticsChartView({
  transactions,
  filterDateRange,
}: AnalyticsChartViewProps) {
  const { t, i18n } = useTranslation();
  const [chartMode, setChartMode] = useState<ChartMode>("line");
  const [entityType, setEntityType] = useState<EntityType>("category");
  const [selectedEntity, setSelectedEntity] = useState<string | null>(null);

  const analytics = useAnalyticsPeriod(transactions);

  // Every chart below adds up amounts as they are stored, so hand them amounts
  // already in the display currency. Otherwise a ledger with accounts in two
  // currencies adds euros to dollars and the totals disagree with Overview.
  const { convertBetweenCurrencies, selectedCurrency } = useCurrency();
  const toDisplayCurrency = useCallback(
    (list: Transaction[]) =>
      list.map((tx) => {
        const target = selectedCurrency || "USD";
        if ((tx.currency || target) === target) return tx;
        return {
          ...tx,
          amount: convertBetweenCurrencies(tx.amount, tx.currency, target),
          currency: target,
          // The currency breakdown still groups by where the money came from.
          source_currency: tx.currency,
        };
      }),
    [convertBetweenCurrencies, selectedCurrency],
  );
  const displayTransactions = useMemo(
    () => toDisplayCurrency(analytics.currentPeriodTransactions),
    [analytics.currentPeriodTransactions, toDisplayCurrency],
  );
  const displayPreviousTransactions = useMemo(
    () => toDisplayCurrency(analytics.previousPeriodTransactions),
    [analytics.previousPeriodTransactions, toDisplayCurrency],
  );

  // When a date range is picked in the filter bar, show exactly that range
  // instead of the default "this month", which would hide every result.
  const filterFrom = filterDateRange?.from;
  const filterTo = filterDateRange?.to ?? filterDateRange?.from;
  const filterFromTime = filterFrom?.getTime();
  const filterToTime = filterTo?.getTime();
  const { setCustomRange, setPeriod } = analytics;
  const followsFilter = useRef(false);
  useEffect(() => {
    if (filterFromTime === undefined || filterToTime === undefined) {
      // The filter was removed: leave its dates behind too.
      if (followsFilter.current) setPeriod("1M");
      followsFilter.current = false;
      return;
    }
    followsFilter.current = true;
    setCustomRange(new Date(filterFromTime), new Date(filterToTime));
  }, [filterFromTime, filterToTime, setCustomRange, setPeriod]);

  const handleNavigateBack = useCallback(() => {
    if (analytics.canNavigateBack) {
      analytics.navigateBack();
    }
  }, [analytics]);

  const handleNavigateForward = useCallback(() => {
    if (analytics.canNavigateForward) {
      analytics.navigateForward();
    }
  }, [analytics]);

  const { containerRef } = useSwipeNavigation({
    onSwipeRight: handleNavigateBack,
    onSwipeLeft: handleNavigateForward,
    minSwipeDistance: 50,
  });

  const handleEntitySelect = useCallback((entityName: string | null) => {
    setSelectedEntity(entityName);
  }, []);

  const handleEntityTypeChange = useCallback((type: EntityType) => {
    setEntityType(type);
    setSelectedEntity(null);
  }, []);

  return (
    <div className="space-y-2">
      {/* Summary Header */}
      <div>
        <SpendingSummaryHeader
          totalSpent={analytics.totalSpent}
          previousTotalSpent={analytics.previousTotalSpent}
          spentDelta={analytics.spentDelta}
          periodLabel={analytics.periodLabel}
          hasPreviousPeriod={analytics.previousRange !== null}
        />
      </div>

      {/* Main Chart Card */}
      <ThemedCard className="overflow-hidden">
        <ThemedCardContent className="p-4 sm:p-6">
          {/* Chart Type Toggles + Navigation */}
          <div className="flex items-center justify-between mb-4">
            {/* Navigation chevron (desktop) */}
            <button
              onClick={handleNavigateBack}
              disabled={!analytics.canNavigateBack}
              className="p-1.5 rounded-full hover:bg-muted transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label={t("analytics.chart.previousPeriod", {
                defaultValue: "Previous period",
              })}
            >
              <ChevronLeft className="h-5 w-5 text-muted-foreground" />
            </button>

            {/* Chart type toggles */}
            <div className="flex items-center gap-1 bg-muted/60 rounded-full p-1">
              <button
                onClick={() => setChartMode("line")}
                className={`p-2 rounded-full transition-all duration-200 ${
                  chartMode === "line"
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label={t("analytics.chart.lineChart", {
                  defaultValue: "Line chart",
                })}
                title={t("analytics.chart.lineChart", {
                  defaultValue: "Line chart",
                })}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="22 12 18 8 12 14 8 10 2 16" />
                </svg>
              </button>
              <button
                onClick={() => setChartMode("bar")}
                className={`p-2 rounded-full transition-all duration-200 ${
                  chartMode === "bar"
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label={t("analytics.chart.barChart", {
                  defaultValue: "Bar chart",
                })}
                title={t("analytics.chart.barChart", {
                  defaultValue: "Bar chart",
                })}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="12" width="4" height="8" rx="1" />
                  <rect x="10" y="4" width="4" height="16" rx="1" />
                  <rect x="17" y="8" width="4" height="12" rx="1" />
                </svg>
              </button>
              <button
                onClick={() => setChartMode("pie")}
                className={`p-2 rounded-full transition-all duration-200 ${
                  chartMode === "pie"
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label={t("analytics.chart.pieChart", {
                  defaultValue: "Pie chart",
                })}
                title={t("analytics.chart.pieChart", {
                  defaultValue: "Pie chart",
                })}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12c0-4.97-4.03-9-9-9v9h9z" />
                  <path d="M12 3a9 9 0 1 0 9 9h-9V3z" />
                </svg>
              </button>
            </div>

            {/* Navigation chevron (desktop) */}
            <button
              onClick={handleNavigateForward}
              disabled={!analytics.canNavigateForward}
              className="p-1.5 rounded-full hover:bg-muted transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label={t("analytics.chart.nextPeriod", {
                defaultValue: "Next period",
              })}
            >
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          {/* Swipeable Chart Area */}
          <div
            ref={containerRef}
            className="touch-pan-y"
            style={{ minHeight: "220px" }}
          >
            {chartMode === "line" && (
              <SpendingLineChart
                currentTransactions={displayTransactions}
                previousTransactions={displayPreviousTransactions}
                currentRange={analytics.currentRange}
                previousRange={analytics.previousRange}
                period={analytics.period}
                currentLabel={analytics.periodLabel}
                previousLabel={
                  analytics.previousRange
                    ? formatPeriodLabel(
                        analytics.period,
                        analytics.previousRange,
                        t,
                        i18n.language,
                      )
                    : null
                }
              />
            )}
            {chartMode === "bar" && (
              <SpendingBarChart
                currentTransactions={displayTransactions}
                currentRange={analytics.currentRange}
                period={analytics.period}
              />
            )}
            {chartMode === "pie" && (
              <SpendingPieChart
                transactions={displayTransactions}
                currentRange={analytics.currentRange}
                entityType={entityType}
                onEntitySelect={handleEntitySelect}
                selectedEntity={selectedEntity}
              />
            )}
          </div>

          {/* Period Selector */}
          <div className="pt-4">
            <PeriodSelector
              period={analytics.period}
              onPeriodChange={analytics.setPeriod}
              onCustomRange={analytics.setCustomRange}
            />
          </div>
        </ThemedCardContent>
      </ThemedCard>

      {/* Entity Breakdown Table */}
      <div>
        <ThemedCard>
          <ThemedCardContent className="p-4 sm:p-6">
            <EntityBreakdownTable
              transactions={displayTransactions}
              entityType={entityType}
              onEntityTypeChange={handleEntityTypeChange}
              selectedEntity={selectedEntity}
              onEntitySelect={handleEntitySelect}
              showSliceColors={chartMode === "pie"}
            />
          </ThemedCardContent>
        </ThemedCard>
      </div>
    </div>
  );
}
