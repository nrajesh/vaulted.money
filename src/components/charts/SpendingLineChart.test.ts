import { describe, expect, it } from "vitest";
import { buildChartData } from "./spendingLineData";
import type { Transaction } from "@/data/finance-data";

const spend = (date: Date, amount: number) =>
  ({
    id: `${date.toISOString()}-${amount}`,
    date: date.toISOString(),
    amount: -amount,
    vendor: "Corner shop",
    category: "Food",
    account: "Current",
  }) as unknown as Transaction;

// 1M view of December against November (30 days), seen on 6 December.
const december = {
  from: new Date(2026, 11, 1),
  to: new Date(2026, 11, 31, 23, 59, 59),
};
const november = {
  from: new Date(2026, 10, 1),
  to: new Date(2026, 10, 30, 23, 59, 59),
};
const now = new Date(2026, 11, 6, 12);

describe("spending line chart points", () => {
  const data = buildChartData(
    [
      spend(new Date(2026, 11, 2, 12), 100),
      spend(new Date(2026, 11, 5, 12), 50),
    ],
    [
      spend(new Date(2026, 10, 3, 12), 40),
      spend(new Date(2026, 10, 30, 12), 60),
    ],
    december,
    november,
    "1M",
    now,
  );

  it("has one point per day of the current month", () => {
    expect(data).toHaveLength(31);
  });

  it("stops the current line at today instead of running flat into the future", () => {
    expect(data[5].current).toBe(150); // 6 December
    expect(data[6].current).toBeNull(); // 7 December
    expect(data[30].current).toBeNull();
  });

  it("ends the previous line on its last day instead of dropping to zero", () => {
    expect(data[29].previous).toBe(100); // 30 November
    expect(data[29].previousDate).toBe("30 Nov");
    expect(data[30].previous).toBeNull(); // no 31 November
    expect(data[30].previousDate).toBeUndefined();
  });

  it("shows the whole current line for a period that is over", () => {
    const past = buildChartData([], [], november, null, "1M", now);
    expect(past.every((point) => point.current === 0)).toBe(true);
    expect(past.every((point) => point.previous === null)).toBe(true);
  });

  it("leaves months after today empty in the 6M view", () => {
    const sixMonths = buildChartData(
      [spend(new Date(2026, 11, 2, 12), 100)],
      [],
      { from: new Date(2026, 6, 1), to: new Date(2027, 0, 31, 23, 59, 59) },
      null,
      "6M",
      now,
    );
    expect(sixMonths.map((point) => point.current)).toEqual([
      0,
      0,
      0,
      0,
      0,
      100,
      null,
    ]);
  });
});
