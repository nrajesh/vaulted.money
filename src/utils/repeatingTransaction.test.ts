import { describe, expect, it } from "vitest";
import { nextScheduleDate, planSchedule } from "./scheduleUtils";

const now = new Date(2026, 11, 25, 9);
const day = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("sv") : iso;

const plan = (date: string, frequency?: string, end?: string) =>
  planSchedule({ date, frequency, endDate: end }, now);

describe("planSchedule", () => {
  it.each([
    ["Daily", "1d", "2026-12-26"],
    ["Weekly", "1w", "2027-01-01"],
    ["Monthly", "1m", "2027-01-25"],
    ["Quarterly", "3m", "2027-03-25"],
    ["Yearly", "1y", "2027-12-25"],
  ])("starts after today's entry (%s)", (word, stored, next) => {
    const planned = plan("2026-12-25", word);

    expect(planned?.frequency).toBe(stored);
    expect(day(planned?.date)).toBe(next);
  });

  it("never fills in past occurrences", () => {
    expect(day(plan("2026-09-10", "Monthly")?.date)).toBe("2027-01-10");
  });

  it("starts with today's occurrence of a past entry", () => {
    expect(day(plan("2026-11-25", "Monthly")?.date)).toBe("2026-12-25");
  });

  it.each([undefined, "", "None"])("plans nothing for %s", (frequency) => {
    expect(plan("2026-12-25", frequency)).toBeNull();
  });

  it("plans nothing once the end date has passed", () => {
    expect(plan("2026-09-10", "Monthly", "2026-11-30")).toBeNull();
  });

  it("plans nothing when the end date is before the next one", () => {
    expect(plan("2026-12-25", "Monthly", "2026-12-31")).toBeNull();
  });
});

describe("nextScheduleDate", () => {
  it("moves a quarterly schedule by three months", () => {
    expect(
      nextScheduleDate(new Date(2026, 0, 10, 12), "Quarterly").getMonth(),
    ).toBe(3);
  });
});
