import { type Transaction } from "@/data/finance-data";
import { countsAsSpendingOrIncome } from "@/utils/spendingTotals";
import {
  format,
  differenceInDays,
  addDays,
  startOfMonth,
  addMonths,
  isBefore,
  isAfter,
  startOfDay,
} from "date-fns";
import { type PeriodRange, type PeriodType } from "@/hooks/useAnalyticsPeriod";

export interface DataPoint {
  label: string;
  /** Null for days (or months) after today: nothing has been spent there yet. */
  current: number | null;
  previous: number | null;
  currentDate?: string;
  previousDate?: string;
}

/** Build monthly total spending for 6M/1Y ranges */
function buildMonthlySpending(
  transactions: Transaction[],
  range: PeriodRange,
): Map<string, number> {
  const monthlyMap = new Map<string, number>();

  // Initialize all months in the range
  let monthStart = startOfMonth(range.from);
  while (
    isBefore(monthStart, range.to) ||
    monthStart.getTime() <= range.to.getTime()
  ) {
    const key = format(monthStart, "MMM");
    monthlyMap.set(key, 0);
    monthStart = addMonths(monthStart, 1);
  }

  // Sum spending per month
  transactions
    .filter((t) => t.amount < 0 && countsAsSpendingOrIncome(t))
    .forEach((t) => {
      const txDate = new Date(t.date);
      const key = format(txDate, "MMM");
      if (monthlyMap.has(key)) {
        monthlyMap.set(key, (monthlyMap.get(key) || 0) + Math.abs(t.amount));
      }
    });

  return monthlyMap;
}

/** Build daily cumulative spending for short periods (1W, 1M) */
function buildDailyCumulativeSpending(
  transactions: Transaction[],
  range: PeriodRange,
): Map<number, number> {
  const totalDays = differenceInDays(range.to, range.from) + 1;
  const dailyMap = new Map<number, number>();

  for (let i = 0; i < totalDays; i++) {
    dailyMap.set(i, 0);
  }

  transactions
    .filter((t) => t.amount < 0 && countsAsSpendingOrIncome(t))
    .forEach((t) => {
      const txDate = new Date(t.date);
      txDate.setHours(0, 0, 0, 0);
      const dayIdx = differenceInDays(txDate, range.from);
      if (dayIdx >= 0 && dayIdx < totalDays) {
        dailyMap.set(dayIdx, (dailyMap.get(dayIdx) || 0) + Math.abs(t.amount));
      }
    });

  // Convert to cumulative
  let cumulative = 0;
  for (let i = 0; i < totalDays; i++) {
    cumulative += dailyMap.get(i) || 0;
    dailyMap.set(i, cumulative);
  }

  return dailyMap;
}

/**
 * Points for the line chart: the current period against the previous one,
 * day by day (1W, 1M) or month by month (6M, 1Y).
 *
 * - The current line stops at today. A running total carried flat to the end
 *   of the month read as money already spent on days still to come.
 * - The previous line stops where the previous period ends. November has 30
 *   days, so on 31 December there is no previous day to compare (it used to
 *   drop to zero there).
 */
export function buildChartData(
  currentTransactions: Transaction[],
  previousTransactions: Transaction[],
  currentRange: PeriodRange,
  previousRange: PeriodRange | null,
  period: PeriodType,
  now: Date = new Date(),
): DataPoint[] {
  const today = startOfDay(now);
  const isLongPeriod =
    period === "6M" ||
    period === "1Y" ||
    (period === "custom" &&
      differenceInDays(currentRange.to, currentRange.from) > 62);

  if (isLongPeriod) {
    // Monthly aggregation for 6M/1Y
    const currentMonthly = buildMonthlySpending(
      currentTransactions,
      currentRange,
    );
    const previousMonthly = previousRange
      ? buildMonthlySpending(previousTransactions, previousRange)
      : null;

    const data: DataPoint[] = [];
    const currentKeys = Array.from(currentMonthly.keys());
    const previousKeys = previousMonthly
      ? Array.from(previousMonthly.keys())
      : [];

    const firstMonth = startOfMonth(currentRange.from);
    currentKeys.forEach((label, index) => {
      const monthStart = addMonths(firstMonth, index);
      data.push({
        label,
        current: isAfter(monthStart, today)
          ? null
          : currentMonthly.get(label) || 0,
        previous:
          previousMonthly && previousKeys[index]
            ? previousMonthly.get(previousKeys[index]) || 0
            : null,
        currentDate: label,
        previousDate: previousKeys[index] || undefined,
      });
    });

    return data;
  }

  // Daily cumulative for 1W/1M
  const totalDays = differenceInDays(currentRange.to, currentRange.from) + 1;
  const currentCumulative = buildDailyCumulativeSpending(
    currentTransactions,
    currentRange,
  );
  const previousCumulative = previousRange
    ? buildDailyCumulativeSpending(previousTransactions, previousRange)
    : null;
  const previousDays = previousRange
    ? differenceInDays(previousRange.to, previousRange.from) + 1
    : 0;

  const data: DataPoint[] = [];

  for (let i = 0; i < totalDays; i++) {
    const date = addDays(currentRange.from, i);
    let label: string;
    if (totalDays <= 7) {
      label = format(date, "EEE"); // Mon, Tue
    } else {
      label = format(date, "d"); // 1, 2, 3...
    }

    const hasPreviousDay = previousRange !== null && i < previousDays;
    data.push({
      label,
      current: isAfter(date, today) ? null : currentCumulative.get(i) || 0,
      previous:
        previousCumulative && hasPreviousDay
          ? previousCumulative.get(i) || 0
          : null,
      currentDate: format(date, "d MMM"),
      previousDate: hasPreviousDay
        ? format(addDays(previousRange.from, i), "d MMM")
        : undefined,
    });
  }

  return data;
}
