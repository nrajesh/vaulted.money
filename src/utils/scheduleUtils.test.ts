import { describe, expect, it } from "vitest";
import { missedDates, hasScheduleEnded } from "./scheduleUtils";

describe("hasScheduleEnded", () => {
  it("never ends without an end date", () => {
    expect(hasScheduleEnded(null, new Date(2030, 0, 1))).toBe(false);
    expect(hasScheduleEnded(undefined, new Date(2030, 0, 1))).toBe(false);
  });

  it("still runs on the end date itself", () => {
    const end = new Date(2026, 5, 10, 12).toISOString();
    expect(hasScheduleEnded(end, new Date(2026, 5, 10, 0, 0, 0))).toBe(false);
  });

  it("stops after the end date", () => {
    const end = new Date(2026, 5, 10, 12).toISOString();
    expect(hasScheduleEnded(end, new Date(2026, 5, 11, 0, 0, 0))).toBe(true);
  });

  it("ignores an unreadable end date rather than blocking the schedule", () => {
    expect(hasScheduleEnded("not a date", new Date())).toBe(false);
  });
});

describe("missedDates", () => {
  const now = new Date(2026, 11, 29, 15);
  const late = (date: string, frequency = "1m", endDate?: string) =>
    missedDates({ date, frequency, endDate }, now);

  it("lists what was missed and where the schedule carries on", () => {
    expect(late("2026-12-27")).toEqual({
      missed: ["2026-12-27"],
      next: "2027-01-27",
    });
    expect(late("2026-12-15", "1w")).toEqual({
      missed: ["2026-12-15", "2026-12-22"],
      next: "2026-12-29",
    });
  });

  it("missed nothing when it starts today or later", () => {
    expect(late("2026-12-29")).toEqual({ missed: [], next: "2026-12-29" });
    expect(late("2027-02-01").missed).toEqual([]);
  });

  it("has no next date when it already ended", () => {
    expect(late("2026-12-15", "1w", "2026-12-24")).toEqual({
      missed: ["2026-12-15", "2026-12-22"],
      next: null,
    });
  });
});
