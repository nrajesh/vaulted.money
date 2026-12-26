import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { format } from "date-fns";
import { budgetDay } from "@/lib/utils";
import { calculateAccountStats } from "@/utils/accountUtils";
import { hasActiveMonthlyBudget } from "@/utils/smartBudgetSuggestions";
import type { Transaction } from "@/data/finance-data";
import { getBudgetPeriod } from "@/utils/budgetUtils";
import type { Budget } from "@/types/dataProvider";

const originalZone = process.env.TZ;
const day = (date: Date) => format(date, "yyyy-MM-dd");

describe.each(["America/Denver", "Pacific/Auckland"])("days in %s", (zone) => {
  beforeEach(() => {
    process.env.TZ = zone;
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    if (originalZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalZone;
  });

  it("reads a budget's day as written, however it was saved", () => {
    expect(day(budgetDay("2026-03-01"))).toBe("2026-03-01");
    expect(day(budgetDay("2026-03-01T00:00:00.000Z"))).toBe("2026-03-01");
    expect(day(budgetDay("2026-03-01T12:00:00"))).toBe("2026-03-01");
  });

  it("counts today's entry in a balance and not tomorrow's", () => {
    // Early morning in Auckland and late evening in Denver: both are times
    // when the day in London is a different one.
    vi.setSystemTime(
      zone === "Pacific/Auckland"
        ? new Date(2026, 2, 10, 1)
        : new Date(2026, 2, 10, 23),
    );
    const entry = (date: string, amount: number) =>
      ({ date, amount, account: "Cash", vendor: "Shop" }) as Transaction;
    const { balances } = calculateAccountStats([
      entry("2026-03-10T12:00:00", 5),
      entry("2026-03-11T12:00:00", 7),
    ]);
    expect(balances.get("cash")).toBe(5);
  });

  it("treats a budget ending today as still running", () => {
    vi.setSystemTime(new Date(2026, 2, 10, 23));
    expect(
      hasActiveMonthlyBudget(
        [
          {
            category_name: "Food",
            frequency: "Monthly",
            end_date: "2026-03-10T12:00:00",
          },
        ],
        "Food",
      ),
    ).toBe(true);
  });

  it("includes the whole of a budget's last day", () => {
    const { startDate, endDate } = getBudgetPeriod({
      frequency: "One-time",
      start_date: "2026-03-01T12:00:00",
      end_date: "2026-03-10T12:00:00",
    } as Budget);
    const noon = (d: number) => new Date(2026, 2, d, 12);
    expect(startDate <= noon(1)).toBe(true);
    expect(endDate >= noon(10)).toBe(true);
    expect(endDate >= noon(11)).toBe(false);
  });
});
