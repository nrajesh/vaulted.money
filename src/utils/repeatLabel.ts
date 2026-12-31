import type { TFunction } from "i18next";
import {
  readRepeatOn,
  REPEAT_DAYS,
  type RepeatDay,
  type RepeatRule,
} from "@/utils/repeatRule";

const NAMED = ["Daily", "Weekly", "Monthly", "Yearly", "One-time"] as const;

/**
 * Words for how often a scheduled transaction repeats, in the app language.
 *
 * Schedules store the repeat as a name ("Weekly") or as a short code such as
 * "2w" (every 2 weeks). The code is for the computer, so screens show it as
 * "Every 2 weeks" instead. Anything else is returned as stored.
 */
export function repeatLabel(frequency: string, t: TFunction): string {
  if ((NAMED as readonly string[]).includes(frequency)) {
    return t(`scheduled.repeat.named.${frequency}`, {
      defaultValue: frequency,
    });
  }
  const match = /^(\d+)([dwmy])$/.exec(frequency);
  if (!match) return frequency;
  const count = parseInt(match[1], 10);
  const defaults: Record<string, [string, string]> = {
    d: ["Every day", "Every {{count}} days"],
    w: ["Every week", "Every {{count}} weeks"],
    m: ["Every month", "Every {{count}} months"],
    y: ["Every year", "Every {{count}} years"],
  };
  const [one, other] = defaults[match[2]];
  return t(`scheduled.repeat.${match[2]}`, {
    count,
    defaultValue_one: one,
    defaultValue_other: other,
  });
}

/** "Monday", "Weekday (Mon to Fri)": a day a repeat can be set to. */
export function repeatDayName(
  day: RepeatDay,
  t: TFunction,
  language: string,
): string {
  if (day === "day")
    return t("scheduled.repeatOn.day", { defaultValue: "Day" });
  if (day === "weekday")
    return t("scheduled.repeatOn.weekday", {
      defaultValue: "Weekday (Mon to Fri)",
    });
  if (day === "weekend")
    return t("scheduled.repeatOn.weekend", { defaultValue: "Weekend day" });
  // 4 January 2027 is a Monday, the first of the days.
  const date = new Date(2027, 0, 4 + REPEAT_DAYS.indexOf(day), 12);
  const options = { weekday: "long" } as const;
  try {
    return new Intl.DateTimeFormat(language, options).format(date);
  } catch {
    // An unknown custom language code: fall back to the browser default.
    return new Intl.DateTimeFormat(undefined, options).format(date);
  }
}

/** The repeat in words, with its day: "Every month, on the last Friday". */
export function repeatText(
  rule: RepeatRule,
  t: TFunction,
  language: string,
): string {
  const every = repeatLabel(rule.frequency, t);
  if (!rule.repeat_on) return every;
  const named = readRepeatOn(rule.repeat_on);
  if (!named)
    return t("scheduled.repeatOn.textDate", {
      every,
      day: rule.repeat_on,
      defaultValue: "{{every}}, on day {{day}}",
    });
  const places = {
    first: t("scheduled.repeatOn.first", { defaultValue: "First" }),
    second: t("scheduled.repeatOn.second", { defaultValue: "Second" }),
    third: t("scheduled.repeatOn.third", { defaultValue: "Third" }),
    fourth: t("scheduled.repeatOn.fourth", { defaultValue: "Fourth" }),
    last: t("scheduled.repeatOn.last", { defaultValue: "Last" }),
  };
  const day = repeatDayName(named.day, t, language)
    // "Weekday (Mon to Fri)" explains itself in the list only.
    .replace(/\s*[(（].*[)）]$/, "");
  const inside = (text: string) => text.toLocaleLowerCase();
  return t("scheduled.repeatOn.textNamed", {
    every,
    place: inside(places[named.place]),
    day: ["day", "weekday", "weekend"].includes(named.day) ? inside(day) : day,
    defaultValue: "{{every}}, on the {{place}} {{day}}",
  });
}
