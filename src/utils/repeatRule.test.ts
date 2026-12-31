import { describe, expect, it } from "vitest";
import { formatDateToYYYYMMDD } from "@/lib/utils";
import {
  dateOnDay,
  dateOnWeekday,
  firstOnRule,
  nextScheduleDate,
  REPEAT_ON_PATTERN,
  settleRule,
  startRule,
  type RepeatRule,
} from "./repeatRule";

const day = (text: string) => new Date(`${text}T12:00:00`);
const dates = (from: string, repeat: RepeatRule, count: number) => {
  const rule = startRule(repeat, day(from));
  const found = [day(from)];
  while (found.length < count)
    found.push(nextScheduleDate(found[found.length - 1], rule));
  return found.map(formatDateToYYYYMMDD);
};

describe("the end of the month", () => {
  it("keeps the 31st, on the last day of shorter months", () => {
    expect(dates("2026-12-31", { frequency: "1m" }, 5)).toEqual([
      "2026-12-31",
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
    ]);
  });

  it("keeps the 30th past February", () => {
    expect(dates("2027-01-30", { frequency: "Monthly" }, 3)).toEqual([
      "2027-01-30",
      "2027-02-28",
      "2027-03-30",
    ]);
    expect(dates("2026-11-30", { frequency: "3m" }, 3)).toEqual([
      "2026-11-30",
      "2027-02-28",
      "2027-05-30",
    ]);
  });

  it("goes on from a saved February with the day that was meant", () => {
    const next = nextScheduleDate(day("2027-02-28"), {
      frequency: "1m",
      repeat_on: "31",
    });
    expect(formatDateToYYYYMMDD(next)).toBe("2027-03-31");
  });

  it("puts 29 February back in the next leap year", () => {
    expect(dates("2028-02-29", { frequency: "1y" }, 5)).toEqual([
      "2028-02-29",
      "2029-02-28",
      "2030-02-28",
      "2031-02-28",
      "2032-02-29",
    ]);
  });
});

describe("a named day", () => {
  it.each([
    ["last-weekday", ["2027-01-29", "2027-02-26", "2027-03-31"]],
    ["first-monday", ["2027-01-04", "2027-02-01", "2027-03-01"]],
    ["fourth-thursday", ["2027-01-28", "2027-02-25", "2027-03-25"]],
    ["last-day", ["2027-01-31", "2027-02-28", "2027-03-31"]],
    ["second-weekend", ["2027-01-03", "2027-02-07", "2027-03-07"]],
  ])("%s", (repeat_on, expected) => {
    const rule = { frequency: "1m", repeat_on };
    const first = firstOnRule(day("2027-01-01"), rule);
    expect(dates(formatDateToYYYYMMDD(first), rule, 3)).toEqual(expected);
  });

  it("stays in its month every year", () => {
    expect(
      dates("2026-11-26", { frequency: "1y", repeat_on: "fourth-thursday" }, 3),
    ).toEqual(["2026-11-26", "2027-11-25", "2028-11-23"]);
  });

  it("takes the next month when this month's day has passed", () => {
    const rule = { frequency: "1m", repeat_on: "first-monday" };
    expect(formatDateToYYYYMMDD(firstOnRule(day("2027-01-05"), rule))).toBe(
      "2027-02-01",
    );
    expect(formatDateToYYYYMMDD(firstOnRule(day("2027-01-04"), rule))).toBe(
      "2027-01-04",
    );
  });
});

describe("weekends", () => {
  it.each([
    // Sunday 17 January, and the 31st, a Sunday too.
    ["before", "2027-01-17", "17", "2027-01-15"],
    ["after", "2027-01-17", "17", "2027-01-18"],
    ["before", "2027-01-31", "31", "2027-01-29"],
    ["after", "2027-01-31", "31", "2027-02-01"],
    ["before", "2027-02-28", "31", "2027-02-26"],
  ] as const)(
    "starts in the picked month: %s, %s",
    (weekend_rule, date, repeat_on, expected) => {
      const rule = { frequency: "3m", repeat_on, weekend_rule };
      const saved = settleRule({ ...rule, date });
      expect(saved.date.slice(0, 10)).toBe(expected);
      expect(settleRule(saved)).toEqual(saved);
      // Moved to that date from another one, it still aims for its own day.
      const before = { ...rule, date: "2026-10-30" };
      expect(settleRule({ ...rule, date }, before)).toEqual(saved);
    },
  );

  it("moves to the Friday before and still comes back to its own day", () => {
    // 30 January 2027 is a Saturday, 28 February a Sunday.
    const rule: RepeatRule = {
      frequency: "1m",
      repeat_on: "30",
      weekend_rule: "before",
    };
    expect(dates("2027-01-29", rule, 4)).toEqual([
      "2027-01-29",
      "2027-02-26",
      "2027-03-30",
      "2027-04-30",
    ]);
  });

  it("moves to the Monday after, across the month's end, skipping none", () => {
    // 31 January 2027 and 28 February 2027 are Sundays.
    const rule: RepeatRule = {
      frequency: "1m",
      repeat_on: "31",
      weekend_rule: "after",
    };
    expect(dates("2027-02-01", rule, 4)).toEqual([
      "2027-02-01",
      "2027-03-01",
      "2027-03-31",
      "2027-04-30",
    ]);
  });

  it("moves the 1st back into the month before", () => {
    // 1 May 2027 is a Saturday.
    const rule: RepeatRule = {
      frequency: "1m",
      repeat_on: "1",
      weekend_rule: "before",
    };
    expect(dates("2027-04-01", rule, 4)).toEqual([
      "2027-04-01",
      "2027-04-30",
      "2027-06-01",
      "2027-07-01",
    ]);
  });
});

describe("always forward", () => {
  const rules: RepeatRule[] = ["1d", "2w", "Bi-Weekly", "0d", "Quarterly"].map(
    (frequency) => ({ frequency }),
  );
  for (const repeat_on of ["1", "29", "31", "first-day", "last-sunday"])
    for (const weekend_rule of [undefined, "before", "after"] as const)
      rules.push({ frequency: "1m", repeat_on, weekend_rule });

  it("never stands still or skips a month, whatever date it starts from", () => {
    for (const rule of rules) {
      for (let i = 0; i < 400; i++) {
        const from = new Date(2027, 0, 1 + i, 12);
        const next = nextScheduleDate(from, rule);
        expect(next.getTime()).toBeGreaterThan(from.getTime());
        const days = (next.getTime() - from.getTime()) / 864e5;
        if (rule.frequency === "1m") expect(days).toBeLessThan(63);
        expect(next.getHours()).toBe(12);
      }
    }
  });
});

it("knows a day it can use from one it cannot", () => {
  for (const good of ["1", "31", "last-weekday", "third-friday"])
    expect(REPEAT_ON_PATTERN.test(good)).toBe(true);
  for (const bad of ["0", "32", "fifth-monday", "last", "monday", "last-"])
    expect(REPEAT_ON_PATTERN.test(bad)).toBe(false);
});

describe("picking the day a schedule starts on", () => {
  const now = new Date(2027, 0, 12, 9);

  it("stays in the month until that day has passed", () => {
    expect(dateOnDay("2027-01-13", 17, false, now)).toBe("2027-01-17");
    expect(dateOnDay("2027-01-13", 5, false, now)).toBe("2027-02-05");
    expect(dateOnDay("2027-01-13", 5, true, now)).toBe("2028-01-05");
    expect(dateOnDay("2027-02-10", 31, false, now)).toBe("2027-02-28");
    expect(dateOnDay("2027-12-20", 5, false, now)).toBe("2027-12-05");
    // A start in the past was meant: it stays there.
    expect(dateOnDay("2026-11-20", 5, false, now)).toBe("2026-11-05");
  });

  it("finds the next weekday, the day itself included", () => {
    expect(dateOnWeekday("2027-01-13", 3)).toBe("2027-01-13");
    expect(dateOnWeekday("2027-01-13", 1)).toBe("2027-01-18");
    expect(dateOnWeekday("2027-01-31", 0)).toBe("2027-01-31");
  });
});
