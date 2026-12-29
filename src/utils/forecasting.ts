import { formatDateToYYYYMMDD, roundAmount, toStoredDate } from "@/lib/utils";
import { isSkipped } from "@/utils/scheduleUtils";
import { ScheduledTransaction, Transaction } from "@/types/dataProvider";
import {
  addDays,
  addWeeks,
  addMonths,
  addYears,
  isAfter,
  isBefore,
  parseISO,
  startOfDay,
  endOfDay,
  differenceInDays,
  differenceInWeeks,
} from "date-fns";

/**
 * Projects scheduled transactions into a list of virtual future transactions
 * within a specified date range.
 *
 * @param scheduledTransactions List of active scheduled transactions
 * @param startDate Start of the projection window
 * @param endDate End of the projection window
 * @returns Array of virtual Transaction objects with is_projected: true
 */
const FREQUENCY_MAP: Record<string, { value: number; unit: string }> = {
  Daily: { value: 1, unit: "d" },
  Weekly: { value: 1, unit: "w" },
  "Bi-Weekly": { value: 2, unit: "w" },
  Monthly: { value: 1, unit: "m" },
  Quarterly: { value: 3, unit: "m" },
  Yearly: { value: 1, unit: "y" },
};

export function projectScheduledTransactions(
  scheduledTransactions: ScheduledTransaction[],
  startDate: Date,
  endDate: Date,
): Transaction[] {
  // We return Transaction[] that matches Transaction shape but with extra flags if needed
  const projected: Transaction[] = [];
  const windowStart = startOfDay(startDate);
  const windowEnd = endOfDay(endDate);

  scheduledTransactions.forEach((st) => {
    // Parse next scheduled date
    let currentDate = parseISO(st.date);

    // Safety: If current date is invalid
    if (isNaN(currentDate.getTime())) return;

    // If the scheduled date is BEFORE the window start, we need to fast-forward it
    // to the first occurrence within the window.
    // HOWEVER, for simple reports like "Net Worth", usually we just want everything FROM today.
    // Ideally, the 'st.date' IS the next occurrence. So if it's in the past, it's overdue.
    // If it's in the future, it's upcoming.

    // We iterate while currentDate <= windowEnd
    // But we also need to respect st.recurrence_end_date if exists.
    const recurrenceEnd = st.end_date ? parseISO(st.end_date) : null;

    // Loop limit safety (e.g. 500 instances max per transaction to prevent infinite loops)
    let iterations = 0;
    const MAX_ITERATIONS = 365 * 5; // 5 years of daily

    // Pre-calculate frequency interval to avoid parsing in the loop
    let intervalValue = 1;
    let intervalUnit = "m";

    const mapped = FREQUENCY_MAP[st.frequency];

    if (mapped) {
      intervalValue = mapped.value;
      intervalUnit = mapped.unit;
    } else {
      // Parse "1d", "2w" etc.
      const match = st.frequency.match(/^(\d+)([dwmy])$/);
      if (match) {
        intervalValue = parseInt(match[1], 10);
        intervalUnit = match[2];
      }
    }

    // Optimization: Fast-forward to the projection window if significantly in the past.
    // This turns O(N) iterations into O(1) calculation for old scheduled transactions.
    // Only safe for fixed-length intervals (days/weeks) to avoid drift issues with months/years.
    if (isBefore(currentDate, windowStart)) {
      if (intervalUnit === "d") {
        const diffDays = differenceInDays(windowStart, currentDate);
        if (diffDays > intervalValue) {
          const intervalsToSkip = Math.floor(diffDays / intervalValue);
          if (intervalsToSkip > 0) {
            currentDate = addDays(currentDate, intervalsToSkip * intervalValue);
          }
        }
      } else if (intervalUnit === "w") {
        const diffWeeks = differenceInWeeks(windowStart, currentDate);
        if (diffWeeks > intervalValue) {
          const intervalsToSkip = Math.floor(diffWeeks / intervalValue);
          if (intervalsToSkip > 0) {
            currentDate = addWeeks(
              currentDate,
              intervalsToSkip * intervalValue,
            );
          }
        }
      }
    }

    while (
      isBefore(currentDate, windowEnd) ||
      currentDate.getTime() === windowEnd.getTime()
    ) {
      if (iterations++ > MAX_ITERATIONS) break;

      // Check if passed recurrence end date
      if (recurrenceEnd && isAfter(currentDate, recurrenceEnd)) break;

      // If within window, add to list
      if (
        (isAfter(currentDate, windowStart) ||
          currentDate.getTime() === windowStart.getTime()) &&
        !isSkipped(st.ignored_dates, currentDate)
      ) {
        projected.push({
          id: `proj_${st.id}_${currentDate.toISOString()}`, // Virtual ID
          user_id: st.user_id,
          date: toStoredDate(currentDate.toISOString()),
          amount: st.amount,
          currency: st.currency,
          account: st.account,
          vendor: st.vendor,
          category: st.category,
          sub_category: st.sub_category,
          remarks: st.remarks || "Projected",
          is_scheduled_origin: true,
          is_projected: true, // Flag for UI/Logic to distinguish
          recurrence_id: st.id,
          transfer_id: st.transfer_id,
          created_at: currentDate.toISOString(),
        });
      }

      // A one-time schedule has only its own date.
      if (st.frequency === "One-time") break;

      // Advance Date
      switch (intervalUnit) {
        case "d":
          currentDate = addDays(currentDate, intervalValue);
          break;
        case "w":
          currentDate = addWeeks(currentDate, intervalValue);
          break;
        case "m":
          currentDate = addMonths(currentDate, intervalValue);
          break;
        case "y":
          currentDate = addYears(currentDate, intervalValue);
          break;
        default:
          currentDate = addMonths(currentDate, 1); // Fallback
          break;
      }
    }
  });

  return projected.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
}

/** The dates of one schedule in a period, as the Transactions screen lists them. */
const datesBetween = (schedule: ScheduledTransaction, from: Date, to: Date) =>
  projectScheduledTransactions([schedule], from, to).map((t) =>
    formatDateToYYYYMMDD(t.date),
  );

/** The next date (YYYY-MM-DD) a schedule will post, or null when none is left. */
export function nextOccurrence(
  schedule: ScheduledTransaction,
  now: Date = new Date(),
): string | null {
  const start = parseISO(schedule.date);
  const from = start > now ? start : now;
  // A short look first: a daily schedule has hundreds of dates a year.
  for (const years of [1, 5, 60]) {
    const [first] = datesBetween(schedule, from, addYears(from, years));
    if (first) return first;
  }
  return null;
}

/**
 * The date to show as a schedule's next: its own date, or the one after it
 * when that was skipped. Null when skipping used up its last date.
 */
export function dueDate(schedule: ScheduledTransaction): string | null {
  const own = schedule.date.slice(0, 10);
  const skipped = schedule.ignored_dates?.some(
    (date) => date.slice(0, 10) === own,
  );
  return skipped
    ? nextOccurrence(schedule, parseISO(schedule.date))
    : schedule.date;
}

/** True when the schedule has this day (YYYY-MM-DD), skipped or not. */
export function isOccurrence(
  schedule: ScheduledTransaction,
  day: string,
): boolean {
  const date = parseISO(day.slice(0, 10));
  return (
    datesBetween({ ...schedule, ignored_dates: [] }, date, date).length > 0
  );
}

/**
 * Projected entries without the ones already recorded: a transaction on the
 * same day in the same account, with the same payee and amount, is that
 * payment.
 */
export function notYetRecorded(
  projected: Transaction[],
  recorded: Transaction[],
): Transaction[] {
  const name = (text?: string | null) => (text || "").toLowerCase().trim();
  const keyOf = ({ date, account, vendor, amount, currency }: Transaction) =>
    [
      formatDateToYYYYMMDD(date),
      name(account),
      name(vendor),
      roundAmount(Number(amount), currency),
    ].join("|");
  const known = new Set(recorded.map(keyOf));
  return projected.filter((entry) => !known.has(keyOf(entry)));
}
