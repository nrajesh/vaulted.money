import type { ScheduledTransaction } from "@/types/dataProvider";
import {
  isMonthBased,
  readRepeatOn,
  type RepeatRule,
} from "@/utils/repeatRule";
import { readInterval, type Interval } from "@/utils/scheduleInterval";

/** What the schedule window holds while a repeat is being chosen. */
export interface RepeatChoice extends Interval {
  /** "last-weekday", or "" for the day of the schedule's date. */
  on: string;
  weekend: "" | "before" | "after";
  /**
   * The day a saved schedule aims for, with the date it was saved with. The
   * two differ after a short month (28 February for the 31st) or a weekend.
   */
  saved?: { date: string; day: number };
}

export const readRepeat = (
  schedule?: Partial<ScheduledTransaction> | null,
): RepeatChoice => {
  const { repeat_on, weekend_rule, date } = schedule ?? {};
  const named = !!readRepeatOn(repeat_on);
  return {
    ...readInterval(schedule?.frequency),
    on: named ? repeat_on! : "",
    weekend: weekend_rule ?? "",
    ...(repeat_on &&
      !named &&
      date && { saved: { date: date.slice(0, 10), day: Number(repeat_on) } }),
  };
};

/** The day of the month the repeat falls on when none is named. */
export const ownDay = ({ saved }: RepeatChoice, date: string) =>
  saved && saved.date === date.slice(0, 10)
    ? saved.day
    : Number(date.slice(8, 10));

/** The choice as a schedule stores it. */
export const repeatRuleOf = (
  choice: RepeatChoice,
  date: string,
): RepeatRule & Pick<ScheduledTransaction, "repeat_on" | "weekend_rule"> => {
  const count = Math.max(1, parseInt(choice.value, 10) || 1);
  const frequency = `${count}${choice.unit}`;
  if (!isMonthBased(frequency))
    return { frequency, repeat_on: null, weekend_rule: null };
  const weekend_rule = (!choice.on && choice.weekend) || null;
  const day = ownDay(choice, date);
  return {
    frequency,
    // Days up to the 28th are in every month; the date itself says enough.
    repeat_on: choice.on || (day > 28 || weekend_rule ? String(day) : null),
    weekend_rule,
  };
};
