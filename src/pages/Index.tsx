import { useMemo } from "react";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useTransactionFilters } from "@/hooks/transactions/useTransactionFilters";
import { applyTransactionFilters } from "@/utils/transactionFilters";
import { useTranslation } from "react-i18next";

import { SearchFilterBar } from "@/components/filters/SearchFilterBar";

// New Components
import { RecentActivityFeed } from "@/components/dashboard/RecentActivityFeed";
import { StackedCategoryChart } from "@/components/dashboard/StackedCategoryChart";
import { RunwayCard } from "@/components/dashboard/RunwayCard";
import { BudgetStatusCard } from "@/components/dashboard/BudgetStatusCard";
import { ConsolidatedMetricsCard } from "@/components/dashboard/ConsolidatedMetricsCard";

const Index = () => {
  const { t } = useTranslation();
  const { transactions } = useTransactions();
  const { formatCurrency, convertBetweenCurrencies, selectedCurrency } =
    useCurrency();

  const {
    searchTerm,
    selectedAccounts,
    selectedCategories,
    selectedSubCategories,
    selectedVendors,
    dateRange,
    excludeTransfers,
    minAmount,
    maxAmount,
    transactionType,
  } = useTransactionFilters();
  const filteredTransactions = useMemo(
    () =>
      applyTransactionFilters(transactions, {
        searchTerm,
        selectedAccounts,
        selectedCategories,
        selectedSubCategories,
        selectedVendors,
        dateRange,
        excludeTransfers,
        minAmount,
        maxAmount,
        transactionType,
      }),
    [
      transactions,
      searchTerm,
      selectedAccounts,
      selectedCategories,
      selectedSubCategories,
      selectedVendors,
      dateRange,
      excludeTransfers,
      minAmount,
      maxAmount,
      transactionType,
    ],
  );

  // Calculate Metrics
  const { totalIncome, totalExpenses, totalBalance } = useMemo(() => {
    let income = 0;
    let expenses = 0;
    let balance = 0;

    filteredTransactions.forEach((t) => {
      // For balance, we sum everything (unless filtered out by logic above)
      // Note: "Total Balance" usually implies current state of accounts,
      // but here it seems to represent "Net Change" in the selected period if filters are active.
      // However, if no date filter, it's net worth.
      const amount = convertBetweenCurrencies(
        t.amount,
        t.currency || "USD",
        selectedCurrency || "USD",
      );

      // The shared filter state decides whether transfers belong in these totals.
      if (t.amount > 0) income += amount;
      else expenses += Math.abs(amount);
      balance += amount;
    });

    return {
      totalIncome: income,
      totalExpenses: expenses,
      totalBalance: balance,
    };
  }, [filteredTransactions, selectedCurrency, convertBetweenCurrencies]);

  // Calculate Percentage Changes (Simplified for now - comparing to "previous period" ideally, but reused 0% logic if unknown)
  // To do this properly we'd need to fetch previous period data.
  // For this iteration, I'll simulate or just show the static styles if actual comparison is complex to add right now.
  // Let's stick to the existing logic 'calculatePercentageChange' if we can preserve it, or simplify for the UI update focus.
  // I will reuse the monthly logic from before to get at least some comparison if possible, or just mock it for "UI likeness" if acceptable.
  // Let's bring back the monthly data calculation for the change percentages.

  return (
    <div className="page-container">
      <div className="flex flex-col gap-6">
        {/* No bottom margin: the flex column's own gap already spaces the blocks.
            With both, there were about 50px between the title and the filters. */}
        <div className="app-page-header mb-0 flex flex-col items-start justify-between sm:mb-0 md:flex-row md:items-center">
          <div>
            <h1 className="app-gradient-title app-page-title">
              {t("nav.items.overview", { defaultValue: "Overview" })}
            </h1>
            <p className="app-page-about">
              {t("pages.overview.subtitle", {
                defaultValue: "Where your money stands, and what's next.",
              })}
            </p>
          </div>
        </div>

        {/* Search/Filter Bar */}
        <SearchFilterBar />

        {/* Metric Cards Row 1 */}
        <div className="grid gap-4 md:grid-cols-2">
          <RunwayCard />
          <BudgetStatusCard />
        </div>

        {/* Metric Cards Row 2 - Consolidated */}
        <div>
          <ConsolidatedMetricsCard
            netWorth={formatCurrency(totalBalance)}
            // Income minus spending for the dates shown: not a net worth.
            netLabel={t("dashboard.overview.net", { defaultValue: "Net" })}
            income={formatCurrency(totalIncome)}
            expenses={formatCurrency(totalExpenses)}
          />
        </div>

        {/* Main Content Grid */}
        {/* items-start: the activity feed has five rows at most, so it is as
            tall as its rows instead of being stretched to the chart's height. */}
        <div className="grid items-start gap-4 md:grid-cols-12">
          {/* Chart Section - Takes up 8 columns (approx 2/3) */}
          <div className="md:col-span-8">
            <StackedCategoryChart
              transactions={filteredTransactions}
              className="shadow-sm"
            />
          </div>

          {/* Activity Feed - Takes up 4 columns (approx 1/3) */}
          <div className="md:col-span-4">
            <RecentActivityFeed
              transactions={filteredTransactions}
              className="h-auto shadow-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
