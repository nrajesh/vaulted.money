import { describe, expect, it } from "vitest";
import {
  buildBudgetSuggestions,
  hasActiveMonthlyBudget,
  type SuggestionTransaction,
} from "./smartBudgetSuggestions";

const now = new Date(2026, 11, 16, 12); // 16 Dec 2026
const same = (amount: number) => amount;

const tx = (
  date: string,
  amount: number,
  category = "Food",
  extra: Partial<SuggestionTransaction> = {},
): SuggestionTransaction => ({
  date,
  amount,
  account: "Main",
  currency: "EUR",
  category,
  ...extra,
});

describe("buildBudgetSuggestions", () => {
  it("averages over the months in the window and ignores the current month", () => {
    const result = buildBudgetSuggestions(
      [
        tx("2026-11-10", -100),
        tx("2026-10-10", -200),
        tx("2026-12-05", -999), // this month: not counted
        tx("2026-01-05", -999), // outside a 3 month window
      ],
      { period: 3, now, toLedgerCurrency: same },
    );
    expect(result).toHaveLength(1);
    expect(result[0].averageSpend).toBe(100); // 300 over 3 months, not 2
    // Monthly totals Oct 200, Nov 100, Sep 0: the middle one is 100.
    expect(result[0].typicalSpend).toBe(100);
    expect(result[0].proposedAmount).toBe(100);
  });

  it("converts other currencies before adding", () => {
    const result = buildBudgetSuggestions(
      [
        tx("2026-11-10", -100),
        tx("2026-11-11", -8000, "Food", { account: "NRO", currency: "INR" }),
      ],
      {
        period: 1,
        now,
        toLedgerCurrency: (amount, _account, currency) =>
          currency === "INR" ? amount / 100 : amount,
      },
    );
    expect(result[0].averageSpend).toBe(180);
    expect(result[0].typicalSpend).toBe(180);
  });

  it("nets refunds off, skips income, transfers and groups that came out even", () => {
    const result = buildBudgetSuggestions(
      [
        tx("2026-11-10", -100, "Shopping"),
        tx("2026-11-12", 30, "Shopping"),
        tx("2026-11-10", 500, "Income"),
        tx("2026-11-10", -50, "transfer"),
        tx("2026-11-10", -40, "Card"),
        tx("2026-11-11", 40, "Card"),
      ],
      { period: 1, now, toLedgerCurrency: same },
    );
    expect(result.map((r) => r.category)).toEqual(["Shopping"]);
    expect(result[0].averageSpend).toBe(70);
  });

  it("ranks by transaction count, keeps sub-categories apart and honours the limit", () => {
    const result = buildBudgetSuggestions(
      [
        tx("2026-11-01", -10, "Food", { sub_category: "Cafe" }),
        tx("2026-11-02", -10, "Food", { sub_category: "Cafe" }),
        tx("2026-11-03", -90, "Food", { sub_category: "Dining" }),
      ],
      { period: 1, now, toLedgerCurrency: same, limit: 1 },
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      subCategory: "Cafe",
      transactionCount: 2,
    });
  });

  it("uses the whole history for 'all' and returns nothing without past months", () => {
    const all = buildBudgetSuggestions(
      [tx("2026-09-10", -60), tx("2026-11-10", -60)],
      { period: "all", now, toLedgerCurrency: same },
    );
    expect(all[0].averageSpend).toBe(40); // 120 over Sep, Oct, Nov
    expect(all[0].typicalSpend).toBe(60); // Sep 60, Oct 0, Nov 60
    expect(
      buildBudgetSuggestions([tx("2026-12-10", -60)], {
        period: 3,
        now,
        toLedgerCurrency: same,
      }),
    ).toEqual([]);
  });

  it("is not set by one big purchase: a phone bill with a one-off handset", () => {
    const result = buildBudgetSuggestions(
      [
        tx("2026-09-08", -70, "Bills", { sub_category: "Mobile Phone" }),
        tx("2026-10-08", -72, "Bills", { sub_category: "Mobile Phone" }),
        tx("2026-10-15", -768, "Bills", { sub_category: "Mobile Phone" }),
        tx("2026-11-08", -71, "Bills", { sub_category: "Mobile Phone" }),
      ],
      { period: 3, now, toLedgerCurrency: same },
    );
    expect(result[0].averageSpend).toBeGreaterThan(300);
    expect(result[0].proposedAmount).toBe(71); // not 327
  });

  it("leaves out categories that already have a running monthly budget", () => {
    const budgets = [
      {
        category_name: "Food",
        sub_category_name: "Dining",
        frequency: "Monthly",
      },
      {
        category_name: "Food",
        sub_category_name: "Cafe",
        frequency: "Monthly",
        is_active: false,
      },
      { category_name: "Fun", frequency: "Monthly", is_goal: true },
      {
        category_name: "Gym",
        frequency: "Monthly",
        end_date: "2026-01-01",
      },
    ];
    const result = buildBudgetSuggestions(
      [
        tx("2026-11-01", -10, "Food", { sub_category: "Dining" }),
        tx("2026-11-02", -10, "Food", { sub_category: "Cafe" }),
        tx("2026-11-03", -10, "Fun"),
        tx("2026-11-04", -10, "Gym"),
        tx("2026-11-05", -10, "Travel"),
      ],
      {
        period: 1,
        now,
        toLedgerCurrency: same,
        isExcluded: (category, sub) =>
          hasActiveMonthlyBudget(budgets, category, sub, now),
      },
    );
    // Dining is covered; a switched-off, goal or ended budget does not cover.
    expect(result.map((r) => r.subCategory ?? r.category).sort()).toEqual([
      "Cafe",
      "Fun",
      "Gym",
      "Travel",
    ]);
  });

  it("keeps a transaction on the 1st in its own month", () => {
    const result = buildBudgetSuggestions(
      [
        tx("2026-11-01T00:00:00.000Z", -60),
        tx("2026-12-01T00:00:00.000Z", -99),
      ],
      { period: 1, now, toLedgerCurrency: same },
    );
    // Nov 1st counts for November; Dec 1st is this month and is left out.
    expect(result[0].averageSpend).toBe(60);
  });

  it("counts 1m budgets as monthly and ignores vendor and account budgets", () => {
    const budgets = [
      { category_name: "Food", frequency: "1m" },
      { category_name: "Fun", frequency: "Monthly", budget_scope: "vendor" },
      { category_name: "Gym", frequency: "Monthly", budget_scope: "category" },
    ];
    expect(hasActiveMonthlyBudget(budgets, "Food")).toBe(true);
    expect(hasActiveMonthlyBudget(budgets, "Fun")).toBe(false);
    expect(hasActiveMonthlyBudget(budgets, "Gym")).toBe(true);
  });
});
