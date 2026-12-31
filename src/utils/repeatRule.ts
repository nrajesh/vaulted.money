import type { ScheduledTransaction } from "@/types/dataProvider";
import {
  formatDateToYYYYMMDD,
  parseStoredDate,
  toStoredDate,
} from "@/lib/utils";
import { readInterval } from "@/utils/scheduleInterval";

/*
 * Which days a schedule falls on. Every screen, the forecast, the posting of
 * due payments and the Local API ask here, so they can never disagree.
 *
 * `frequency` says how often. For months and years `repeat_on` says on which
 * day: "31" (the last day of a shorter month) or "last-weekday". Without it,
 * the day of the schedule's own date counts. `weekend_rule` moves a day that
 * falls on a weekend.
 */
export type RepeatRule = Pick<ScheduledTransaction, "frequency"> &
  Partial<Pick<ScheduledTransaction, "repeat_on" | "weekend_rule">>;

export const REPEAT_PLACES = [
  "first",
  "second",
  "third",
  "fourth",
  "last",
] as const;
export type RepeatPlace = (typeof REPEAT_PLACES)[number];

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

/** Monday first, then the kinds of day. */
export const REPEAT_DAYS = [
  ...WEEKDAYS.slice(1),
  "sunday",
  "day",
  "weekday",
  "weekend",
] as const;
export type RepeatDay = (typeof REPEAT_DAYS)[number];

export const REPEAT_ON_PATTERN = new RegExp(
  `^(?:[1-9]|[12]\\d|3[01]|(?:${REPEAT_PLACES.join("|")})-(?:${REPEAT_DAYS.join("|")}))$`,
);

/** "last-weekday" in its two parts; null for a day of the month or nothing. */
export const readRepeatOn = (
  repeatOn: string | null | undefined,
): { place: RepeatPlace; day: RepeatDay } | null => {
  if (!repeatOn || !REPEAT_ON_PATTERN.test(repeatOn)) return null;
  const [place, day] = repeatOn.split("-");
  return day ? { place: place as RepeatPlace, day: day as RepeatDay } : null;
};

const isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

const isKind = (date: Date, kind: RepeatDay) =>
  kind === "day" ||
  (kind === "weekday"
    ? !isWeekend(date)
    : kind === "weekend"
      ? isWeekend(date)
      : WEEKDAYS[date.getDay()] === kind);

/** Every step of the interval in months; null for days and weeks. */
const monthsApart = (frequency: string) => {
  const { value, unit } = readInterval(frequency);
  const count = Math.max(1, parseInt(value, 10));
  return unit === "m" ? count : unit === "y" ? count * 12 : null;
};

/** Whether the interval counts in months or years, so it can name a day. */
export const isMonthBased = (frequency: string) =>
  frequency !== "One-time" && monthsApart(frequency) !== null;

/** The rule with the day it aims for written out, also when it was not. */
const withDay = (rule: RepeatRule, date: Date): RepeatRule =>
  rule.repeat_on ? rule : { ...rule, repeat_on: String(date.getDate()) };

/** The rule's day in a month counted from year 0, at `like`'s time of day. */
const dayInMonth = (rule: RepeatRule, month: number, like: Date): Date => {
  const at = (day: number) =>
    new Date(
      Math.floor(month / 12),
      month % 12,
      day,
      like.getHours(),
      like.getMinutes(),
      like.getSeconds(),
    );
  const length = new Date(Math.floor(month / 12), (month % 12) + 1, 0);
  const lastDay = length.getDate();

  const named = readRepeatOn(rule.repeat_on);
  if (named) {
    const days = Array.from({ length: lastDay }, (_, i) => at(i + 1)).filter(
      (date) => isKind(date, named.day),
    );
    return named.place === "last"
      ? days[days.length - 1]
      : days[REPEAT_PLACES.indexOf(named.place)];
  }

  const day = Math.min(parseInt(rule.repeat_on ?? "1", 10), lastDay);
  const date = at(day);
  if (!rule.weekend_rule || !isWeekend(date)) return date;
  const sunday = date.getDay() === 0;
  // The Friday before or the Monday after, also across the month's edge.
  return at(
    rule.weekend_rule === "before"
      ? day - (sunday ? 2 : 1)
      : day + (sunday ? 1 : 2),
  );
};

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const monthOf = (date: Date) => date.getFullYear() * 12 + date.getMonth();

/**
 * The month a date was meant for: one moved off a weekend can lie in the month
 * before or after it.
 */
const meantMonth = (rule: RepeatRule, date: Date) => {
  const own = monthOf(date);
  return (
    [own, own - 1, own + 1].find((month) =>
      sameDay(dayInMonth(rule, month, date), date),
    ) ?? own
  );
};

/**
 * The occurrence after `date`. Going on from a shortened month needs the rule
 * from `startRule`, or 31 January would become 28 February and stay the 28th.
 */
export function nextScheduleDate(date: Date, repeat: RepeatRule | string) {
  const given = typeof repeat === "string" ? { frequency: repeat } : repeat;
  const step = monthsApart(given.frequency);
  if (step === null) {
    const { value, unit } = readInterval(given.frequency);
    // A zero interval would return the same date forever, and the caller loops
    // until the date reaches today, which would hang the app on launch.
    const count = Math.max(1, parseInt(value, 10));
    const next = new Date(date);
    next.setDate(next.getDate() + count * (unit === "w" ? 7 : 1));
    return next;
  }
  const rule = withDay(given, date);
  let month = meantMonth(rule, date) + step;
  // From a date that is not the rule's own (set by hand, or by an older
  // version) the next one can lie before it: Sunday 1 August moved to Friday.
  while (dayInMonth(rule, month, date) <= date) month += step;
  return dayInMonth(rule, month, date);
}

/**
 * A schedule's rule with its day of the month kept, for going through several
 * dates and for saving when it moves on. Days up to the 28th are in every
 * month, so only a later one, or one moved off weekends, has to be kept.
 */
export function startRule<T extends RepeatRule>(schedule: T, date: Date): T {
  if (!isMonthBased(schedule.frequency) || schedule.repeat_on) return schedule;
  return date.getDate() > 28 || schedule.weekend_rule
    ? { ...schedule, repeat_on: String(date.getDate()) }
    : schedule;
}

/** Whether `date` is the rule's day itself, before any move off a weekend. */
const isOwnDay = (rule: RepeatRule, date: Date) =>
  sameDay(
    dayInMonth({ ...rule, weekend_rule: null }, monthOf(date), date),
    date,
  );

/**
 * The first day on or after `date` that the rule allows. Sunday the 17th with
 * "Friday before" is Friday the 15th, not a day a month later.
 */
export function firstOnRule(date: Date, repeat: RepeatRule): Date {
  if (!isMonthBased(repeat.frequency)) return date;
  const rule = withDay(repeat, date);
  if (!rule.weekend_rule && !readRepeatOn(rule.repeat_on) && !repeat.repeat_on)
    return date;
  const month = monthOf(date);
  if (isOwnDay(rule, date)) return dayInMonth(rule, month, date);
  const start = new Date(date).setHours(0, 0, 0, 0);
  for (const each of [month - 1, month, month + 1, month + 2]) {
    const found = dayInMonth(rule, each, date);
    if (found.getTime() >= start) return found;
  }
  return date;
}

/**
 * The date a schedule starts on when another day of the month is picked for it
 * (yyyy-MM-dd): in the same month, or the next month (for a yearly one, the
 * next year) when that day has already passed. The 31st is the last day of a
 * shorter month.
 */
export function dateOnDay(
  from: string,
  day: number,
  yearly: boolean,
  now: Date = new Date(),
): string {
  const [year, month] = from.split("-").map(Number);
  const inMonth = (index: number) => {
    const last = new Date(year, index + 1, 0).getDate();
    return formatDateToYYYYMMDD(new Date(year, index, Math.min(day, last), 12));
  };
  const today = formatDateToYYYYMMDD(now);
  const same = inMonth(month - 1);
  return same < today && from >= today
    ? inMonth(month - 1 + (yearly ? 12 : 1))
    : same;
}

/** The first Monday, Tuesday... (0 is Sunday) on or after a date. */
export function dateOnWeekday(from: string, weekday: number): string {
  const date = parseStoredDate(from);
  date.setDate(date.getDate() + ((weekday - date.getDay() + 7) % 7));
  return formatDateToYYYYMMDD(date);
}

/**
 * A schedule as it is saved: the date is one the rule allows, and nothing is
 * kept that its interval cannot use. `before` is the saved schedule when one
 * is edited: a day of the month follows a newly picked date, unless the day
 * itself was chosen too.
 */
export function settleRule<T extends RepeatRule & { date: string }>(
  schedule: T,
  before?: RepeatRule & { date: string },
): T {
  const { repeat_on, weekend_rule } = schedule;
  if (!repeat_on && !weekend_rule) return schedule;
  if (!isMonthBased(schedule.frequency))
    return { ...schedule, repeat_on: null, weekend_rule: null };

  const date = parseStoredDate(toStoredDate(schedule.date));
  const named = readRepeatOn(repeat_on);
  const moved =
    !!before && toStoredDate(before.date) !== toStoredDate(schedule.date);
  const rule: RepeatRule = {
    frequency: schedule.frequency,
    repeat_on:
      !repeat_on ||
      (!named &&
        moved &&
        repeat_on === before.repeat_on &&
        !isOwnDay(schedule, date) &&
        !sameDay(firstOnRule(date, schedule), date))
        ? String(date.getDate())
        : repeat_on,
    // A named day already says what it is.
    weekend_rule: named ? null : (weekend_rule ?? null),
  };
  return {
    ...schedule,
    ...rule,
    date: toStoredDate(firstOnRule(date, rule).toISOString()),
  };
}
