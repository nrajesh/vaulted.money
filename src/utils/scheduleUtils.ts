import { toStoredDate } from "@/lib/utils";
import { formatDateToYYYYMMDD, parseStoredDate } from "@/lib/utils";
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

/** True when this day of a schedule was skipped (deleted on its own). */
export function isSkipped(
  ignored: string[] | undefined,
  occurrence: Date,
): boolean {
  const day = formatDateToYYYYMMDD(occurrence);
  return !!ignored?.some(
    (date) => formatDateToYYYYMMDD(parseStoredDate(date)) === day,
  );
}

/**
 * What "Current & future" copies from an edited occurrence onto its schedule.
 *
 * A schedule keeps its amount signed (negative is money out), the same as the
 * Scheduled screen shows and posts it. The edit form holds an unsigned figure
 * and takes the sign from its Expense or Income tab, so the caller passes the
 * signed `amount`; copying the form's figure made an expense schedule post as
 * income from then on. The frequency is copied only when the form really
 * has one (not "None").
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
  // An occurrence that carries no frequency of its own shows "None" in the
  // form. Writing that onto the schedule made it fall back to monthly, so a
  // quarterly or "3m" schedule quietly changed. The schedule keeps its own.
  const keepsOwnFrequency =
    !edit.recurrenceFrequency || edit.recurrenceFrequency === "None";
  return {
    ...schedule,
    account: edit.account,
    vendor: edit.vendor,
    category: edit.category || "",
    sub_category: edit.sub_category || null,
    amount: edit.amount,
    remarks: edit.remarks || null,
    frequency: keepsOwnFrequency
      ? schedule.frequency
      : (edit.recurrenceFrequency as ScheduledTransaction["frequency"]),
    end_date: edit.recurrenceEndDate || null,
  };
}

/** Moves a schedule on by one interval: "Monthly", "Quarterly", "3m" and so on. */
export function nextScheduleDate(currentDate: Date, frequency: string): Date {
  const newDate = new Date(currentDate);
  let intervalValue = 1;
  let intervalUnit = "m";

  if (frequency === "Quarterly") {
    intervalValue = 3;
  } else if (["Daily", "Weekly", "Monthly", "Yearly"].includes(frequency)) {
    switch (frequency) {
      case "Daily":
        intervalUnit = "d";
        break;
      case "Weekly":
        intervalUnit = "w";
        break;
      case "Monthly":
        intervalUnit = "m";
        break;
      case "Yearly":
        intervalUnit = "y";
        break;
    }
  } else {
    const match = frequency.match(/^(\d+)([dwmy])$/);
    if (match) {
      // A zero interval would return the same date forever, and the caller
      // loops until the date reaches today, which would hang the app on launch.
      intervalValue = Math.max(1, parseInt(match[1], 10));
      intervalUnit = match[2];
    }
  }

  switch (intervalUnit) {
    case "d":
      newDate.setDate(newDate.getDate() + intervalValue);
      break;
    case "w":
      newDate.setDate(newDate.getDate() + intervalValue * 7);
      break;
    case "m":
      newDate.setMonth(newDate.getMonth() + intervalValue);
      break;
    case "y":
      newDate.setFullYear(newDate.getFullYear() + intervalValue);
      break;
    default:
      newDate.setMonth(newDate.getMonth() + 1);
      break;
  }
  return newDate;
}

/** The words the transaction window uses, as a schedule stores them. */
export const REPEAT_FREQUENCIES: Record<string, string> = {
  Daily: "1d",
  Weekly: "1w",
  Monthly: "1m",
  Quarterly: "3m",
  Yearly: "1y",
};

/** The window's word for a stored interval, or "None" when it has no word. */
export const repeatWord = (frequency?: string | null) =>
  Object.keys(REPEAT_FREQUENCIES).find(
    (word) => word === frequency || REPEAT_FREQUENCIES[word] === frequency,
  ) ?? "None";

/**
 * The schedule a new repeating entry needs. The entry is the first occurrence,
 * so the schedule starts at the next one that is today or later; past ones are
 * never filled in. Null when nothing is left to schedule.
 */
export function planSchedule(
  entry: {
    date: string;
    frequency?: string | null;
    endDate?: string | null;
  },
  now: Date = new Date(),
): { date: string; frequency: string; end_date: string | null } | null {
  const frequency = REPEAT_FREQUENCIES[entry.frequency ?? ""];
  if (!frequency) return null;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const first = parseStoredDate(entry.date);
  let next = nextScheduleDate(first, frequency);
  while (next < today) next = nextScheduleDate(next, frequency);

  if (hasScheduleEnded(entry.endDate, next)) return null;
  return {
    date: toStoredDate(next.toISOString()),
    frequency,
    end_date: entry.endDate || null,
  };
}

/** How far back a new schedule can start. */
export const LATEST_START_MONTHS_AGO = 12;

/**
 * A schedule entered late: the days it already missed, and the first one that
 * is today or later (null when it ends before that). Missed days are never
 * posted by themselves; the window asks whether to record them.
 */
export function missedDates(
  entry: { date: string; frequency: string; endDate?: string | null },
  now: Date = new Date(),
): { missed: string[]; next: string | null } {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const missed: string[] = [];
  let day = parseStoredDate(entry.date);
  while (day < today) {
    if (hasScheduleEnded(entry.endDate, day)) return { missed, next: null };
    missed.push(formatDateToYYYYMMDD(day));
    day = nextScheduleDate(day, entry.frequency);
  }
  return {
    missed,
    next: hasScheduleEnded(entry.endDate, day)
      ? null
      : formatDateToYYYYMMDD(day),
  };
}

/** What the schedule window hands over when it is saved. */
export type ScheduleFormValues = Partial<ScheduledTransaction> & {
  frequency_value?: string | number;
  frequency_unit?: string;
  recurrence_end_date?: string;
  receivingAmount?: number;
  /** Days already missed that are to be recorded as transactions. */
  recordDates?: string[];
};

/**
 * The window's values as a schedule stores them. Every page that opens the
 * window uses this, so none of them can lose the end date or the interval.
 */
export function scheduleFromForm(
  values: ScheduleFormValues,
  accounts: { name: string; currency?: string | null }[],
): Omit<ScheduledTransaction, "id" | "created_at"> &
  Pick<ScheduleFormValues, "receivingAmount" | "recordDates"> {
  const { frequency_value, frequency_unit, recurrence_end_date, ...rest } =
    values;
  return {
    ...rest,
    // The form gives a plain day; keep it at local noon so it stays that day
    // when the processing reads it in another time zone.
    date: values.date ? toStoredDate(values.date) : values.date,
    frequency: `${frequency_value}${frequency_unit}`,
    // The form calls it recurrence_end_date; a schedule stores end_date.
    // An empty box clears the end, so the schedule runs on.
    end_date: recurrence_end_date || null,
    currency:
      accounts.find((account) => account.name === values.account)?.currency ||
      "USD",
  } as Omit<ScheduledTransaction, "id" | "created_at">;
}
