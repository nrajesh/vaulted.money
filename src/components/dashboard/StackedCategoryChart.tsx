import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { countsAsSpendingOrIncome } from "@/utils/spendingTotals";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Transaction } from "@/data/finance-data";
import { ChartFigure } from "@/components/charts/ChartFigure";
import { SERIES_COLORS } from "@/components/charts/seriesColors";
import { useIsMobile } from "@/hooks/use-mobile";
import { legendLabel } from "@/components/charts/legendLabel";

interface StackedCategoryChartProps {
  transactions: Transaction[];
  className?: string;
}

export const StackedCategoryChart = ({
  transactions,
  className,
}: StackedCategoryChartProps) => {
  const { formatCurrency, convertBetweenCurrencies, selectedCurrency } =
    useCurrency();
  const { t: translate } = useTranslation();
  // Phones get smaller chart text so a long legend does not fill the screen.
  // 11px is the floor (WCAG has no minimum, but below it figures stop being
  // readable); text stays in the page's text colour for contrast.
  const isMobile = useIsMobile();
  const textSize = isMobile ? 11 : 12;
  const uncategorizedLabel = translate(
    "dashboard.spendingByCategory.uncategorized",
    { defaultValue: "Uncategorized" },
  );

  const { data, subCategories } = useMemo(() => {
    // 1. Group by Category -> SubCategory -> Amount
    const categoryMap = new Map<string, Map<string, number>>();

    transactions.forEach((t) => {
      // Only expenses for this chart usually? Reference image says "Spending by Category"
      if (t.amount >= 0) return;
      // Moving money between your own accounts is not spending.
      if (!countsAsSpendingOrIncome(t)) return;

      const amount = Math.abs(
        convertBetweenCurrencies(
          t.amount,
          t.currency || selectedCurrency,
          selectedCurrency,
        ),
      );
      const catName = t.category || uncategorizedLabel;
      const subCatName = t.sub_category || "Other"; // Or maybe 'General'

      if (!categoryMap.has(catName)) {
        categoryMap.set(catName, new Map());
      }
      const subMap = categoryMap.get(catName)!;
      subMap.set(subCatName, (subMap.get(subCatName) || 0) + amount);
    });

    // 2. Convert to Array and Sort by Total Spend
    const chartData = Array.from(categoryMap.entries()).map(
      ([category, subMap]) => {
        const entry: {
          category: string;
          total: number;
          [key: string]: string | number;
        } = {
          category,
          total: 0,
        };
        let total = 0;
        subMap.forEach((amt, sub) => {
          entry[sub] = amt;
          total += amt;
        });
        entry.total = total;
        return entry;
      },
    );

    // Sort by total desc
    chartData.sort((a, b) => b.total - a.total);

    // Top 5 Categories
    const topCategories = chartData.slice(0, 5);

    // Collect all subcategories actually present in top 5
    const presentSubCats = new Set<string>();
    topCategories.forEach((d) => {
      Object.keys(d).forEach((k) => {
        if (k !== "category" && k !== "total") presentSubCats.add(k);
      });
    });

    return { data: topCategories, subCategories: Array.from(presentSubCats) };
  }, [
    transactions,
    convertBetweenCurrencies,
    selectedCurrency,
    uncategorizedLabel,
  ]);

  // What the chart shows, in words: the biggest categories and their totals.
  const chartLabel =
    data.length === 0
      ? translate("a11y.charts.stackedCategoriesEmpty", {
          defaultValue:
            "Bar chart of spending by category. There is no spending to show.",
        })
      : translate("a11y.charts.stackedCategories", {
          top: data
            .slice(0, 3)
            .map((row) => `${row.category} ${formatCurrency(row.total)}`)
            .join(", "),
          defaultValue:
            "Bar chart of spending by category, split by sub-category. Top: {{top}}.",
        });

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle as="h2">
          {translate("dashboard.spendingByCategory.title", {
            defaultValue: "Spending by category",
          })}
        </CardTitle>
        <CardDescription>
          {translate("dashboard.spendingByCategory.description", {
            defaultValue: "Top spending categories broken down by sub-category",
          })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartFigure
          label={chartLabel}
          className="h-[350px] w-full"
          table={{
            headers: [
              translate("a11y.charts.col.name", { defaultValue: "Name" }),
              translate("a11y.charts.col.amount", { defaultValue: "Amount" }),
            ],
            rows: data.map((row) => [row.category, formatCurrency(row.total)]),
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              accessibilityLayer={false}
              data={data}
              margin={
                isMobile
                  ? { top: 12, right: 8, left: 0, bottom: 0 }
                  : { top: 20, right: 30, left: 20, bottom: 5 }
              }
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="category"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: textSize }}
                tickMargin={10}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(value: number) => formatCurrency(value)}
                tick={{ fontSize: textSize }}
              />
              <Tooltip
                cursor={{ fill: "transparent" }}
                formatter={(value: unknown) => formatCurrency(value as number)}
                contentStyle={{
                  fontSize: `${textSize}px`,
                  borderRadius: "8px",
                  border: "none",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                }}
              />
              {/* The colours name the sub-categories; without a legend they were colour only. */}
              <Legend
                iconType="circle"
                iconSize={isMobile ? 8 : 14}
                wrapperStyle={{ fontSize: `${textSize}px` }}
                formatter={legendLabel(`${textSize}px`)}
              />

              {subCategories.map((sub, index) => (
                <Bar
                  key={sub}
                  dataKey={sub}
                  stackId="a"
                  fill={SERIES_COLORS[index % SERIES_COLORS.length]}
                  radius={[0, 0, 0, 0]}
                  barSize={isMobile ? 36 : 50}
                />
              ))}
              {/* Just to ensure top radius for the last one? Recharts stack handles this poorly with standard radius... 
                  we might leave it sqaure or try a trick, but square is standard for stacked.
              */}
            </BarChart>
          </ResponsiveContainer>
        </ChartFigure>
      </CardContent>
    </Card>
  );
};
