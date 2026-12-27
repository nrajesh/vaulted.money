import { budgetDay } from "@/lib/utils";
import { ChartFigure } from "@/components/charts/ChartFigure";
import { useTranslation } from "react-i18next";
import React from "react";
import {
  ThemedCard,
  ThemedCardContent,
  ThemedCardDescription,
  ThemedCardHeader,
  ThemedCardTitle,
} from "@/components/ThemedCard";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Line,
  BarChart,
  Bar,
} from "recharts";
import { useCurrency } from "@/contexts/CurrencyContext";
import { legendLabel } from "@/components/charts/legendLabel";
import {
  monthKeyFor,
  monthStartFor,
  shortMonthLabel,
  longMonthLabel,
} from "@/utils/monthLabels";
import { useTheme } from "@/contexts/ThemeContext";
import { Budget, Transaction } from "@/data/finance-data";

interface TrendsAndAnalyticsProps {
  transactions: Transaction[];
  budgets: Budget[];
}

const TrendsAndAnalytics: React.FC<TrendsAndAnalyticsProps> = ({
  transactions,
  budgets,
}) => {
  const { formatCurrency, convertBetweenCurrencies, selectedCurrency } =
    useCurrency();
  const { t } = useTranslation();

  const monthlyData = React.useMemo(() => {
    const dataByMonth: Record<string, { income: number; expenses: number }> =
      {};

    transactions.forEach((t) => {
      const month = monthKeyFor(new Date(t.date));
      if (!dataByMonth[month]) {
        dataByMonth[month] = { income: 0, expenses: 0 };
      }
      if (t.category !== "Transfer") {
        const convertedAmount = convertBetweenCurrencies(
          t.amount,
          t.currency,
          selectedCurrency,
        );
        if (convertedAmount > 0) {
          dataByMonth[month].income += convertedAmount;
        } else {
          dataByMonth[month].expenses += Math.abs(convertedAmount);
        }
      }
    });

    return Object.entries(dataByMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, values]) => {
        const monthDate = monthStartFor(month);
        const totalBudgetForMonth = budgets
          .filter((b) => {
            const startDate = budgetDay(b.start_date);
            const endDate = b.end_date ? budgetDay(b.end_date) : null;
            return (
              b.is_active &&
              b.frequency === "1m" &&
              startDate <= monthDate &&
              (!endDate || endDate >= monthDate)
            );
          })
          .reduce(
            (sum, b) =>
              sum +
              convertBetweenCurrencies(
                b.target_amount,
                b.currency,
                selectedCurrency,
              ),
            0,
          );

        return {
          month,
          ...values,
          budgetTarget: totalBudgetForMonth > 0 ? totalBudgetForMonth : null,
        };
      });
  }, [transactions, budgets, selectedCurrency, convertBetweenCurrencies]);

  const { isFinancialPulse } = useTheme();

  const incomeName = t("a11y.charts.col.income", { defaultValue: "Income" });
  const expensesName = t("a11y.charts.col.expenses", {
    defaultValue: "Expenses",
  });
  const budgetName = t("a11y.charts.col.budget", {
    defaultValue: "Budget target",
  });
  // An area or line needs two points. With one month it would draw nothing
  // but two dots, so a single month is shown as bars instead.
  const isSingleMonth = monthlyData.length === 1;
  // Months that hold only transfers stay in the series as zero points; the
  // chart is empty only when no month has any income or spending.
  const hasActivity = monthlyData.some(
    (row) => row.income > 0 || row.expenses > 0,
  );
  const axisColor = isFinancialPulse
    ? "#94a3b8"
    : "hsl(var(--muted-foreground))";
  const axisLine = isFinancialPulse
    ? "rgba(255,255,255,0.1)"
    : "hsl(var(--border))";
  const tooltipStyle = {
    backgroundColor: isFinancialPulse
      ? "rgba(0,0,0,0.8)"
      : "hsl(var(--popover))",
    borderColor: axisLine,
    color: isFinancialPulse ? "white" : "hsl(var(--popover-foreground))",
    fontSize: "11px",
  };

  return (
    <ThemedCard className="col-span-full">
      <ThemedCardHeader>
        <ThemedCardTitle as="h2" className="app-gradient-title">
          {t("reports.trends.title", { defaultValue: "Trends and analytics" })}
        </ThemedCardTitle>
        <ThemedCardDescription>
          {t("reports.trends.description", {
            defaultValue: "Monthly patterns in your spending and income.",
          })}
        </ThemedCardDescription>
      </ThemedCardHeader>
      <ThemedCardContent>
        {!hasActivity ? (
          <p
            role="status"
            className="py-16 text-center text-sm text-muted-foreground"
          >
            {t("reports.trends.empty", {
              defaultValue:
                "No income or spending in this period. Widen the date range to see the trend.",
            })}
          </p>
        ) : (
          <>
            <ChartFigure
              label={t("a11y.charts.trends", {
                defaultValue:
                  "Area chart of monthly spending and income, with the budget target.",
              })}
              table={{
                headers: [
                  t("a11y.charts.col.month", { defaultValue: "Month" }),
                  t("a11y.charts.col.income", { defaultValue: "Income" }),
                  t("a11y.charts.col.expenses", { defaultValue: "Expenses" }),
                  t("a11y.charts.col.budget", {
                    defaultValue: "Budget target",
                  }),
                ],
                rows: monthlyData.map((row) => [
                  row.month,
                  formatCurrency(row.income),
                  formatCurrency(row.expenses),
                  row.budgetTarget === null
                    ? ""
                    : formatCurrency(row.budgetTarget),
                ]),
              }}
            >
              <ResponsiveContainer width="100%" height={300}>
                {isSingleMonth ? (
                  <BarChart accessibilityLayer={false} data={monthlyData}>
                    <CartesianGrid vertical={false} stroke={axisLine} />
                    <XAxis
                      dataKey="month"
                      tickFormatter={shortMonthLabel}
                      minTickGap={24}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      stroke={axisLine}
                    />
                    <YAxis
                      tickFormatter={(value) => formatCurrency(Number(value))}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      stroke={axisLine}
                    />
                    <Tooltip
                      labelFormatter={(label) => longMonthLabel(String(label))}
                      formatter={(value) => formatCurrency(Number(value))}
                      contentStyle={tooltipStyle}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: "11px" }}
                      iconSize={8}
                      formatter={legendLabel("11px")}
                    />
                    <Bar
                      dataKey="income"
                      name={incomeName}
                      fill="#22c55e"
                      maxBarSize={72}
                    />
                    <Bar
                      dataKey="expenses"
                      name={expensesName}
                      fill="#ef4444"
                      maxBarSize={72}
                    />
                    {monthlyData[0].budgetTarget !== null && (
                      <Bar
                        dataKey="budgetTarget"
                        name={budgetName}
                        fill="#ff7300"
                        maxBarSize={72}
                      />
                    )}
                  </BarChart>
                ) : (
                  <AreaChart accessibilityLayer={false} data={monthlyData}>
                    <defs>
                      <linearGradient
                        id="gradientIncome"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#22c55e"
                          stopOpacity={0.8}
                        />
                        <stop
                          offset="95%"
                          stopColor="#22c55e"
                          stopOpacity={0}
                        />
                      </linearGradient>
                      <linearGradient
                        id="gradientExpenses"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#ef4444"
                          stopOpacity={0.8}
                        />
                        <stop
                          offset="95%"
                          stopColor="#ef4444"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      stroke={
                        isFinancialPulse ? "rgba(255,255,255,0.1)" : "#e5e7eb"
                      }
                    />
                    <XAxis
                      dataKey="month"
                      tickFormatter={shortMonthLabel}
                      minTickGap={24}
                      tick={{
                        fill: isFinancialPulse ? "#94a3b8" : "#666",
                        fontSize: 11,
                      }}
                      stroke={
                        isFinancialPulse ? "rgba(255,255,255,0.1)" : "#e5e7eb"
                      }
                    />
                    <YAxis
                      tickFormatter={(value) => formatCurrency(Number(value))}
                      tick={{
                        fill: isFinancialPulse ? "#94a3b8" : "#666",
                        fontSize: 11,
                      }}
                      stroke={
                        isFinancialPulse ? "rgba(255,255,255,0.1)" : "#e5e7eb"
                      }
                    />
                    <Tooltip
                      labelFormatter={(label) => longMonthLabel(String(label))}
                      formatter={(value) => formatCurrency(Number(value))}
                      contentStyle={{
                        backgroundColor: isFinancialPulse
                          ? "rgba(0,0,0,0.8)"
                          : "white",
                        borderColor: isFinancialPulse
                          ? "rgba(255,255,255,0.1)"
                          : "#e5e7eb",
                        color: isFinancialPulse ? "white" : "black",
                        fontSize: "11px",
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: "11px" }}
                      iconSize={8}
                      formatter={(value) => (
                        <span
                          style={{
                            fontSize: "11px",
                            color: "hsl(var(--foreground))",
                          }}
                        >
                          {value}
                        </span>
                      )}
                    />
                    <Area
                      type="monotone"
                      dataKey="income"
                      name={incomeName}
                      stroke="#22c55e"
                      fill="url(#gradientIncome)"
                      fillOpacity={1}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      name={expensesName}
                      stroke="#ef4444"
                      fill="url(#gradientExpenses)"
                      fillOpacity={1}
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="budgetTarget"
                      stroke="#ff7300"
                      strokeWidth={2}
                      name={budgetName}
                      dot={false}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </ChartFigure>
            {isSingleMonth && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                {t("reports.trends.oneMonth", {
                  defaultValue:
                    "Only one month falls in this period, so there is no trend to draw yet. Widen the date range to see how it changes.",
                })}
              </p>
            )}
          </>
        )}
      </ThemedCardContent>
    </ThemedCard>
  );
};

export default TrendsAndAnalytics;
