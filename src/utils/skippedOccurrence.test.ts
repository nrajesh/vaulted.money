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
  it("leaves a skipped date out too", () => {
    const dates = generateScheduledOccurrences(
      [schedule],
      new Date(2027, 0, 1),
      new Date(2027, 2, 15),
    ).map((o) => o.date.getMonth());
    expect(dates).toEqual([0, 2]);
  });
});
