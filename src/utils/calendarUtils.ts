import { isAfter, isBefore, parseISO, startOfDay } from "date-fns";
import { ScheduledTransaction } from "@/types/dataProvider";
import { nextScheduleDate, startRule } from "@/utils/repeatRule";
import { hasScheduleEnded, isSkipped } from "@/utils/scheduleUtils";

export interface ScheduledOccurrence {
  original: ScheduledTransaction;
  date: Date;
  amount: number;
}

export const generateScheduledOccurrences = (
  scheduledTransactions: ScheduledTransaction[],
  startDate: Date,
  endDate: Date,
): ScheduledOccurrence[] => {
  const occurrences: ScheduledOccurrence[] = [];
  const start = startOfDay(startDate);
  const end = startOfDay(endDate);

  scheduledTransactions.forEach((t) => {
    // Parse next scheduled date
    let current = startOfDay(parseISO(t.date));

    // If start date is in past relative to range start, we might need to project forward?
    // Actually, t.date is the "Next scheduled date". So it should be >= today usually.
    // If we are viewing a future month, we need to project from t.date.
    // If we are viewing a past month, we can't easily reconstruction past occurrences from "next date" unless we reverse calculate or use "last_processed".
    // "Scheduled transactions in future not displayed" -> User wants to see FUTURE.
    // So we invoke this for current/future months.

    // Safety break
    let limit = 0;
    const rule = startRule(t, current);
    // The last day of the range and the schedule's own end date both count.
    while (
      !isAfter(current, end) &&
      !hasScheduleEnded(t.end_date, current) &&
      limit < 1000
    ) {
      if (!isBefore(current, start) && !isSkipped(t.ignored_dates, current)) {
        occurrences.push({
          original: t,
          date: current,
          amount: t.amount,
        });
      }

      if (t.frequency === "One-time") break;
      current = nextScheduleDate(current, rule);
      limit++;
    }
  });

  return occurrences;
};
