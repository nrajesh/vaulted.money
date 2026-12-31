import { describe, expect, it } from "vitest";
import { computeRunningBalances } from "./runningBalance";

const tx = (
  id: string,
  account: string,
  amount: number,
  date: string,
  created = "2026-01-01T00:00:00Z",
) => ({ id, account, amount, date, created_at: created });

describe("computeRunningBalances", () => {
  it("adds each account's transactions to its starting balance, oldest first", () => {
    const balances = computeRunningBalances(
      [
        tx("c", "Main", -30, "2026-03-01"),
        tx("a", "Main", 100, "2026-01-01"),
        tx("b", "Savings", 50, "2026-02-01"),
      ],
      new Map([
        ["main", 10],
        ["savings", 1000],
      ]),
    );
    expect(balances.get("a")).toBe(110);
    expect(balances.get("c")).toBe(80);
    expect(balances.get("b")).toBe(1050);
  });

  it("orders same-day rows by when they were saved, not by list order", () => {
    const balances = computeRunningBalances(
      [
        tx("second", "Main", -5, "2026-01-01", "2026-01-02T00:00:00Z"),
        tx("first", "Main", 20, "2026-01-01", "2026-01-01T00:00:00Z"),
      ],
      new Map(),
    );
    expect(balances.get("first")).toBe(20);
    expect(balances.get("second")).toBe(15);
  });

  it("keeps the third decimal of a currency that has one", () => {
    const dinar = { currency: "KWD" };
    const balances = computeRunningBalances(
      [
        { ...tx("a", "Main", 1.234, "2026-01-01"), ...dinar },
        { ...tx("b", "Main", 1.234, "2026-01-02"), ...dinar },
        {
          ...tx("p", "Main", -0.004, "2026-06-01"),
          ...dinar,
          is_projected: true,
        },
      ],
      new Map(),
    );
    expect([...balances.values()]).toEqual([1.234, 2.468, 2.464]);
  });

  it("keeps forecasts out of real balances and avoids decimal drift", () => {
    const balances = computeRunningBalances(
      [
        tx("a", "Main", 0.1, "2026-01-01"),
        tx("b", "Main", 0.2, "2026-01-02"),
        { ...tx("p", "Main", -50, "2026-06-01"), is_projected: true },
      ],
      new Map(),
    );
    expect(balances.get("b")).toBe(0.3);
    expect(balances.get("p")).toBe(-49.7);
  });

  it("projects a balance for each upcoming bill from what is due by then", () => {
    const forecast = (id: string, date: string) => ({
      ...tx(id, "Main", -10, date),
      is_projected: true,
    });
    const balances = computeRunningBalances(
      [
        forecast("p2", "2027-02-25"),
        forecast("p1", "2027-01-25"),
        tx("later", "Main", 500, "2027-02-01"),
        tx("now", "Main", 100, "2026-12-01"),
      ],
      new Map(),
    );
    expect(balances.get("p1")).toBe(90);
    // The real entry between the two counts, and never includes forecasts.
    expect(balances.get("later")).toBe(600);
    expect(balances.get("p2")).toBe(580);
  });

  it("matches account names ignoring case and spaces", () => {
    const balances = computeRunningBalances(
      [tx("a", " MAIN ", 5, "2026-01-01")],
      new Map([["main", 1]]),
    );
    expect(balances.get("a")).toBe(6);
  });

  it("orders a day by when rows were saved even if their times differ", () => {
    const balances = computeRunningBalances(
      [
        tx("late", "Main", -5, "2026-01-01T18:00:00Z", "2026-01-01T09:00:00Z"),
        tx("early", "Main", 20, "2026-01-01T00:00:00Z", "2026-01-01T10:00:00Z"),
      ],
      new Map(),
    );
    expect(balances.get("late")).toBe(-5);
    expect(balances.get("early")).toBe(15);
  });
});
