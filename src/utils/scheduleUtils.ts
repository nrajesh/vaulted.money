import type { ScheduledTransaction } from "@/types/dataProvider";

/**
 * True when a recurring transaction's next occurrence falls after its end
 * date, so it must not be created. The end date itself still counts: a
 * schedule ending today still runs today.
 */
export function hasScheduleEnded(
  endDate: string | null | undefined,
  occurrence: Date,
): boolean {
  if (!endDate) return false;
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return false;
  end.setHours(23, 59, 59, 999);
  return occurrence.getTime() > end.getTime();
}

/**
 * What "Current & future" copies from an edited occurrence onto its schedule.
 *
 * A schedule keeps its amount signed (negative is money out), the same as the
 * Scheduled screen shows and posts it. The edit form holds an unsigned figure
 * and takes the sign from its Expense or Income tab, so the caller passes the
 * signed `amount`; copying the form's figure made an expense schedule post as
 * income from then on.
 */
export function applyOccurrenceEditToSchedule(
  schedule: ScheduledTransaction,
  edit: {
    account: string;
    vendor: string;
    category?: string;
    sub_category?: string;
    /** Signed: negative for an expense, positive for income. */
    amount: number;
    remarks?: string;
    recurrenceFrequency?: string;
    recurrenceEndDate?: string;
  },
): ScheduledTransaction {
  return {
    ...schedule,
    account: edit.account,
    vendor: edit.vendor,
    category: edit.category || "",
    sub_category: edit.sub_category || null,
    amount: edit.amount,
    remarks: edit.remarks || null,
    frequency: edit.recurrenceFrequency as ScheduledTransaction["frequency"],
    end_date: edit.recurrenceEndDate || null,
  };
}
