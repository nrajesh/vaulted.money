import { describe, expect, it } from "vitest";
import type { ScheduledTransaction } from "@/types/dataProvider";
import { projectScheduledTransactions } from "./forecasting";
import { generateScheduledOccurrences } from "./calendarUtils";

const schedule = {
  id: "s",
  date: "2027-01-01T12:00:00",
  amount: -10,
  account: "Checking",
  vendor: "Rent",
  frequency: "Monthly",
  ignored_dates: ["2027-02-01"],
} as unknown as ScheduledTransaction;

describe("a skipped occurrence", () => {
  it("is left out of the forecast, and only that one", () => {
    const dates = projectScheduledTransactions(
      [schedule],
      new Date(2027, 0, 1),
      new Date(2027, 2, 15),
    ).map((t) => t.date.slice(0, 10));
    expect(dates).toEqual(["2027-01-01", "2027-03-01"]);
  });
});

describe("the calendar", () => {
  const days = (over: Partial<ScheduledTransaction>) =>
    generateScheduledOccurrences(
      [{ ...schedule, ignored_dates: [], ...over }],
      new Date(2026, 11, 1),
      new Date(2026, 11, 31, 23, 59),
    ).map((o) => o.date.getDate());

  it("shows a payment on the last day of the month", () => {
    expect(days({ date: "2026-12-31T12:00:00" })).toEqual([31]);
  });

  it("stops at a schedule's end date, which still counts", () => {
    expect(
      days({
        date: "2026-12-03T12:00:00",
        frequency: "1w",
        end_date: "2026-12-17T12:00:00",
      }),
    ).toEqual([3, 10, 17]);
  });

  it("leaves a skipped date out too", () => {
    const dates = generateScheduledOccurrences(
      [schedule],
      new Date(2027, 0, 1),
      new Date(2027, 2, 15),
    ).map((o) => o.date.getMonth());
    expect(dates).toEqual([0, 2]);
  });
});
