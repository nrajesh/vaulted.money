"use client";

import { useId, useMemo } from "react";
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { type Transaction } from "@/data/finance-data";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useTranslation } from "react-i18next";
import { type PeriodRange, type PeriodType } from "@/hooks/useAnalyticsPeriod";
import { buildChartData, type DataPoint } from "./spendingLineData";

interface SpendingLineChartProps {
  currentTransactions: Transaction[];
  previousTransactions: Transaction[];
  currentRange: PeriodRange;
  previousRange: PeriodRange | null;
  period: PeriodType;
  /** Names the two lines in the legend, e.g. "This month" and "November 2026". */
  currentLabel: string;
  previousLabel: string | null;
}

/** Compute a tick interval so the x-axis shows ~6-8 labels max */
function computeTickInterval(totalPoints: number): number {
  if (totalPoints <= 8) return 0; // show all
  if (totalPoints <= 14) return 1; // every other
  if (totalPoints <= 31) return 4; // every 5th day for 1M
  return Math.ceil(totalPoints / 7) - 1;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: DataPoint;
    [key: string]: unknown;
  }>;
  formatCurrency: (amount: number) => string;
}

const CustomTooltip = ({
  active,
  payload,
  formatCurrency,
}: CustomTooltipProps) => {
  const { t } = useTranslation();
  if (!active || !payload || payload.length === 0) return null;

  const dataPoint = payload[0]?.payload as DataPoint | undefined;
  if (!dataPoint) return null;

  const currentVal = dataPoint.current;
  const previousVal = dataPoint.previous;
  const hasCurrent = currentVal != null;
  const hasPrevious = previousVal != null && previousVal > 0;
  const delta = hasCurrent && hasPrevious ? currentVal - previousVal : 0;
  const isLower = delta < 0;
  const isHigher = delta > 0;

  return (
    <div className="bg-popover text-popover-foreground rounded-xl shadow-xl border border-border p-3 min-w-[160px]">
      <div className="flex items-center justify-between gap-4 mb-2">
        <span className="text-sm font-semibold text-muted-foreground">
          {t("analytics.chart.spent", { defaultValue: "Spent" })}
        </span>
        {hasCurrent && hasPrevious && (
          <span
            className={`text-sm font-bold ${isLower ? "text-emerald-700 dark:text-emerald-400" : isHigher ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}
          >
            {isLower ? "▼" : isHigher ? "▲" : ""}{" "}
            {formatCurrency(Math.abs(delta))}
          </span>
        )}
      </div>
      <div className="space-y-1">
        {hasCurrent && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[11px] text-muted-foreground">
              {dataPoint.currentDate || dataPoint.label}
            </span>
            <span className="text-[11px] font-bold text-foreground">
              {formatCurrency(currentVal)}
            </span>
          </div>
        )}
        {hasPrevious && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[11px] text-muted-foreground">
              {dataPoint.previousDate ||
                t("analytics.chart.previousShort", { defaultValue: "prev" })}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {formatCurrency(previousVal)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export function SpendingLineChart({
  currentTransactions,
  previousTransactions,
  currentRange,
  previousRange,
  period,
  currentLabel,
  previousLabel,
}: SpendingLineChartProps) {
  const { formatCurrency } = useCurrency();
  const { t } = useTranslation();
  const currentLineGradientId = useId().replace(/:/g, "");

  const tickColor = "hsl(var(--analytics-axis))";
  const gridColor = "hsl(var(--analytics-grid))";
  const currentLineColor = `url(#${currentLineGradientId})`;
  const previousLineColor = "hsl(var(--foreground))";
  const cursorColor = "hsl(var(--analytics-cursor))";
  const activeDotColor = "hsl(var(--analytics-dot))";
  const activeDotOutline = "hsl(var(--background))";

  const chartData = useMemo(
    () =>
      buildChartData(
        currentTransactions,
        previousTransactions,
        currentRange,
        previousRange,
        period,
      ),
    [
      currentTransactions,
      previousTransactions,
      currentRange,
      previousRange,
      period,
    ],
  );

  const maxValue = useMemo(() => {
    return Math.max(
      ...chartData.map((d) => Math.max(d.current ?? 0, d.previous ?? 0)),
      1,
    );
  }, [chartData]);

  if (
    chartData.every(
      (d) =>
        (d.current === null || d.current === 0) &&
        (d.previous === null || d.previous === 0),
    )
  ) {
    return (
      <div className="w-full h-[220px] sm:h-[260px] flex items-center justify-center text-muted-foreground text-sm">
        {t("analytics.chart.noData", {
          defaultValue: "No spending data for this period",
        })}
      </div>
    );
  }

  const showPreviousLine = chartData.some(
    (d) => d.previous !== null && d.previous > 0,
  );

  return (
    <div className="w-full">
      <div className="h-[220px] sm:h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
          >
            <defs>
              <linearGradient
                id={currentLineGradientId}
                x1="0"
                y1="0"
                x2="1"
                y2="0"
              >
                <stop
                  offset="0%"
                  stopColor="hsl(var(--analytics-line-current-from))"
                />
                <stop
                  offset="100%"
                  stopColor="hsl(var(--analytics-line-current-to))"
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={gridColor} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: tickColor, fontSize: 11 }}
              tickMargin={8}
              interval={computeTickInterval(chartData.length)}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: tickColor, fontSize: 11 }}
              tickFormatter={(v) => {
                if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
                return String(Math.round(v));
              }}
              width={50}
              domain={[0, maxValue * 1.15]}
            />
            <Tooltip
              content={<CustomTooltip formatCurrency={formatCurrency} />}
              cursor={{
                stroke: cursorColor,
                strokeWidth: 1,
                strokeDasharray: "4 4",
              }}
            />

            {/* Previous period line - lighter */}
            {showPreviousLine && (
              <Line
                dataKey="previous"
                type="monotone"
                stroke={previousLineColor}
                strokeOpacity={0.65}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: previousLineColor, strokeWidth: 0 }}
              />
            )}

            {/* Current period line - bold */}
            <Line
              dataKey="current"
              type="monotone"
              stroke={currentLineColor}
              strokeWidth={2.5}
              dot={false}
              activeDot={{
                r: 5,
                fill: activeDotColor,
                stroke: activeDotOutline,
                strokeWidth: 2,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {/* Names the two lines: a running total of spending for each period. */}
      <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-foreground">
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-1 w-5 rounded-full bg-[linear-gradient(90deg,hsl(var(--analytics-line-current-from)),hsl(var(--analytics-line-current-to)))]"
          />
          {currentLabel}
        </li>
        {showPreviousLine && previousLabel && (
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-0.5 w-5 rounded-full bg-foreground/65"
            />
            {previousLabel}
          </li>
        )}
      </ul>
    </div>
  );
}
