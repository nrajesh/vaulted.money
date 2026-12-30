import React from "react";
import {
  ThemedCard,
  ThemedCardContent,
  ThemedCardDescription,
  ThemedCardHeader,
  ThemedCardTitle,
} from "@/components/ThemedCard";
import { AlertTriangle, BarChart2, ShoppingCart, Banknote } from "lucide-react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useTranslation } from "react-i18next";
import { Budget, Transaction } from "@/data/finance-data";
import { Payee } from "@/components/dialogs/AddEditPayeeDialog";
import { useNavigate } from "react-router-dom";

import { calculateBudgetSpent } from "@/utils/budgetUtils";
import {
  PAYMENT_DAYS,
  accountOutlooks,
  upcomingEntries,
} from "@/utils/accountOutlook";
import { outlookWarning } from "@/components/management/accountStatus";
import { categoryPathLabel } from "@/utils/categoryPath";
import { useTransactions } from "@/contexts/TransactionsContext";

interface AlertsAndInsightsProps {
  historicalTransactions: Transaction[];
  accounts: Payee[];
  budgets: Budget[];
}

const AlertsAndInsights: React.FC<AlertsAndInsightsProps> = ({
  historicalTransactions,
  accounts,
  budgets,
}) => {
  const { t, i18n } = useTranslation();
  const { convertBetweenCurrencies, selectedCurrency, formatCurrency } =
    useCurrency();
  const {
    vendors,
    transactions,
    scheduledTransactions,
    accounts: allAccounts,
  } = useTransactions();
  const navigate = useNavigate();

  const handleAccountClick = (accountName: string) => {
    navigate("/transactions", { state: { filterAccount: accountName } });
  };

  const handleVendorClick = (vendorName: string) => {
    const isAccount = accounts.some((acc) => acc.name === vendorName);
    const filterKey = isAccount ? "filterAccount" : "filterVendor";
    navigate("/transactions", { state: { [filterKey]: vendorName } });
  };

  const handleCategoryClick = (categoryName: string) => {
    if (categoryName === "Transfer") return;
    navigate("/transactions", { state: { filterCategory: categoryName } });
  };

  const handleSubCategoryClick = (subCategoryName: string) => {
    navigate("/transactions", {
      state: { filterSubCategory: subCategoryName },
    });
  };

  // Balances and budgets are facts about today, so both come from the whole
  // ledger: judged on the filtered list, an account looked overdrawn as soon as
  // the filter left out the money that came in. The same rules as the Accounts
  // page, a month ahead (see accountOutlook.ts).
  const lowBalanceAlerts = React.useMemo(() => {
    const now = new Date();
    const outlooks = accountOutlooks(
      accounts,
      upcomingEntries(transactions, scheduledTransactions, now, PAYMENT_DAYS),
      now,
    );
    return accounts.flatMap((account) => {
      const outlook = outlooks.get(account.id);
      if (outlook?.level !== "red") return [];
      const warning = outlookWarning(
        outlook,
        t,
        (amount) => formatCurrency(amount, account.currency || undefined),
        i18n.language,
      );
      return [{ accountName: account.name, warning }];
    });
  }, [accounts, transactions, scheduledTransactions, formatCurrency, t, i18n]);

  // 2. Calculate Budget Overrun Alerts
  const budgetOverrunAlerts = React.useMemo(() => {
    const alerts: {
      displayName: string;
      /** With its sub-category: two budgets can share a category. */
      label: string;
      subCategory: string | null;
      percentage: number;
      scope: string;
    }[] = [];

    // Filter budgets to active ones
    const activeBudgets = budgets.filter(
      (b) => b.is_active !== false && !b.is_goal,
    );

    activeBudgets.forEach((budget) => {
      const targetAmount = convertBetweenCurrencies(
        budget.target_amount,
        budget.currency,
        selectedCurrency,
      );

      // Calculate spent in selected currency
      const spentInSelectedCurrency = calculateBudgetSpent(
        budget as unknown as import("@/types/dataProvider").Budget, // Cast to avoid type mismatch
        transactions,
        allAccounts as unknown as import("@/types/dataProvider").Account[],
        vendors as unknown as import("@/types/dataProvider").Vendor[],
        convertBetweenCurrencies,
        selectedCurrency,
      );

      const percentage =
        targetAmount > 0 ? (spentInSelectedCurrency / targetAmount) * 100 : 0;

      if (percentage >= 90) {
        const scope = budget.budget_scope || "category";
        const displayName =
          scope !== "category" && budget.budget_scope_name
            ? budget.budget_scope_name
            : budget.category_name!;
        alerts.push({
          displayName,
          label:
            scope === "category"
              ? categoryPathLabel(displayName, budget.sub_category_name || "")
              : displayName,
          subCategory:
            scope === "category" ? budget.sub_category_name || null : null,
          percentage: Math.round(percentage),
          scope,
        });
      }
    });

    return alerts.sort((a, b) => b.percentage - a.percentage);
  }, [
    transactions,
    budgets,
    selectedCurrency,
    convertBetweenCurrencies,
    allAccounts,
    vendors,
  ]);

  // 3. Calculate Key insights from historical data
  const keyInsights = React.useMemo(() => {
    const expenseCategoryCounts: Record<string, number> = {};
    const expenseVendorCounts: Record<string, number> = {};
    const accountActivityCounts: Record<string, number> = {};

    historicalTransactions.forEach((t) => {
      if (t.category !== "Transfer") {
        accountActivityCounts[t.account] =
          (accountActivityCounts[t.account] || 0) + 1;
      }
      if (t.amount < 0 && t.category !== "Transfer") {
        expenseCategoryCounts[t.category] =
          (expenseCategoryCounts[t.category] || 0) + 1;
        expenseVendorCounts[t.vendor] =
          (expenseVendorCounts[t.vendor] || 0) + 1;
      }
    });

    const getTopThree = (counts: Record<string, number>) =>
      Object.entries(counts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3);

    return {
      topCategories: getTopThree(expenseCategoryCounts),
      topVendors: getTopThree(expenseVendorCounts),
      topAccounts: getTopThree(accountActivityCounts),
    };
  }, [historicalTransactions]);

  return (
    <ThemedCard>
      <ThemedCardHeader>
        <ThemedCardTitle as="h2" className="app-gradient-title">
          Alerts and insights
        </ThemedCardTitle>
        <ThemedCardDescription>
          {t("accountLimits.alertsScope", {
            defaultValue:
              "Alerts look at your accounts and budgets as they are today, whatever dates you pick. Insights follow your filters.",
          })}
        </ThemedCardDescription>
      </ThemedCardHeader>
      <ThemedCardContent className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <h3 className="app-section-title flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2 text-destructive-text" />
            Financial alerts
          </h3>
          {lowBalanceAlerts.length === 0 && budgetOverrunAlerts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No financial alerts to show. Great job!
            </p>
          ) : (
            <>
              {lowBalanceAlerts.length > 0 && (
                <div>
                  <h4 className="font-semibold text-sm mb-2">
                    Low balance warnings:
                  </h4>
                  <ul className="space-y-2 list-disc pl-5 text-sm">
                    {lowBalanceAlerts.map((alert, index: number) => (
                      <li key={`${alert.accountName}-${index}`}>
                        <span
                          onClick={() => handleAccountClick(alert.accountName)}
                          className="font-semibold cursor-pointer hover:text-primary hover:underline"
                        >
                          {alert.accountName}
                        </span>
                        {": "}
                        {alert.warning}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {budgetOverrunAlerts.length > 0 && (
                <div className="mt-4">
                  <h4 className="font-semibold text-sm mb-2">
                    Budget overrun warnings:
                  </h4>
                  <ul className="space-y-2 list-disc pl-5 text-sm">
                    {budgetOverrunAlerts.map((alert, index) => (
                      <li key={`${alert.displayName}-${index}`}>
                        <span
                          onClick={() => {
                            if (alert.scope === "account") {
                              handleAccountClick(alert.displayName);
                            } else if (alert.scope === "vendor") {
                              handleVendorClick(alert.displayName);
                            } else if (alert.scope === "sub_category") {
                              handleSubCategoryClick(alert.displayName);
                            } else if (alert.subCategory) {
                              navigate("/transactions", {
                                state: {
                                  filterCategory: alert.displayName,
                                  filterSubCategory: alert.subCategory,
                                },
                              });
                            } else {
                              handleCategoryClick(alert.displayName);
                            }
                          }}
                          className="font-semibold cursor-pointer hover:text-primary hover:underline"
                        >
                          {alert.label}
                        </span>{" "}
                        budget is at{" "}
                        <span
                          className={`font-bold ${alert.percentage >= 100 ? "text-destructive-text" : "text-amber-700 dark:text-amber-400"}`}
                        >
                          {alert.percentage}%
                        </span>{" "}
                        of its limit.
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        <div className="space-y-4">
          <h3 className="app-section-title">Key insights</h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-start">
              <BarChart2 className="h-5 w-5 mr-3 mt-1 text-primary flex-shrink-0" />
              <div>
                <p className="font-semibold">Top spending categories</p>
                {keyInsights.topCategories.length > 0 ? (
                  <p className="text-muted-foreground">
                    {keyInsights.topCategories.map(([name], index) => (
                      <React.Fragment key={name}>
                        <span
                          onClick={() => handleCategoryClick(name)}
                          className="cursor-pointer hover:text-primary hover:underline"
                        >
                          {name}
                        </span>
                        {index < keyInsights.topCategories.length - 1
                          ? ", "
                          : ""}
                      </React.Fragment>
                    ))}
                  </p>
                ) : (
                  <p className="text-muted-foreground">No spending data.</p>
                )}
              </div>
            </div>
            <div className="flex items-start">
              <ShoppingCart className="h-5 w-5 mr-3 mt-1 text-primary flex-shrink-0" />
              <div>
                <p className="font-semibold">Most frequented vendors</p>
                {keyInsights.topVendors.length > 0 ? (
                  <p className="text-muted-foreground">
                    {keyInsights.topVendors.map(([name], index) => (
                      <React.Fragment key={name}>
                        <span
                          onClick={() => handleVendorClick(name)}
                          className="cursor-pointer hover:text-primary hover:underline"
                        >
                          {name}
                        </span>
                        {index < keyInsights.topVendors.length - 1 ? ", " : ""}
                      </React.Fragment>
                    ))}
                  </p>
                ) : (
                  <p className="text-muted-foreground">No spending data.</p>
                )}
              </div>
            </div>
            <div className="flex items-start">
              <Banknote className="h-5 w-5 mr-3 mt-1 text-primary flex-shrink-0" />
              <div>
                <p className="font-semibold">Most active accounts</p>
                {keyInsights.topAccounts.length > 0 ? (
                  <p className="text-muted-foreground">
                    {keyInsights.topAccounts.map(([name], index) => (
                      <React.Fragment key={name}>
                        <span
                          onClick={() => handleAccountClick(name)}
                          className="cursor-pointer hover:text-primary hover:underline"
                        >
                          {name}
                        </span>
                        {index < keyInsights.topAccounts.length - 1 ? ", " : ""}
                      </React.Fragment>
                    ))}
                  </p>
                ) : (
                  <p className="text-muted-foreground">No transaction data.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </ThemedCardContent>
    </ThemedCard>
  );
};

export default AlertsAndInsights;
