import { describe, expect, it } from "vitest";
import type { Transaction } from "@/types/dataProvider";
import { computeAnalytics } from "@/api/compute/analytics";
import { incomeExpenseReport } from "@/api/compute/reports";
import {
  countsAsSpendingOrIncome,
  isTransferCategory,
  sourceCurrency,
  sumIncomeAndExpenses,
} from "./spendingTotals";

const identity = (amount: number) => amount;
const day = "2026-12-10";

const tx = (
  amount: number,
  category: string,
  extra: Partial<Transaction> = {},
): Transaction =>
  ({
    id: `${category}-${amount}-${Math.random()}`,
    user_id: "l",
    date: `${day}T12:00:00.000Z`,
    amount,
    currency: "EUR",
    account: "Checking",
    vendor: "Somewhere",
    category,
    created_at: day,
    ...extra,
  }) as Transaction;

// One month of money: pay, shopping, an unlabelled spend, three ways of writing
// a transfer, and a linked pair whose owner chose "Keep my categories".
const month = [
  tx(3000, "Salary"),
  tx(-120, "Food"),
  tx(-30, ""),
  tx(-500, "Transfer"),
  tx(500, "transfer"),
  tx(-200, "  TRANSFER "),
  tx(-80, "Savings plan", { transfer_id: "t-1" }),
  tx(80, "Savings plan", { transfer_id: "t-1" }),
];

describe("the transfer rule", () => {
  it("reads the category, ignoring case and spaces", () => {
    expect(isTransferCategory("Transfer")).toBe(true);
    expect(isTransferCategory(" transfer ")).toBe(true);
    expect(isTransferCategory("Transfers")).toBe(false);
    expect(isTransferCategory("")).toBe(false);
    expect(isTransferCategory(null)).toBe(false);
  });

  it("keeps a linked leg that was left in its own category", () => {
    expect(
      countsAsSpendingOrIncome({ category: "Savings plan" } as Transaction),
    ).toBe(true);
  });
});

describe("one total for every screen", () => {
  const spending = sumIncomeAndExpenses(month, identity);

  it("leaves transfers out of income and expenses", () => {
    // Food 120 + unlabelled 30 + the kept pair's outgoing leg 80.
    expect(spending.expenses).toBe(230);
    expect(spending.income).toBe(3080);
    expect(spending.net).toBe(2850);
  });

  it("is what Overview, Reports and the Local API all report", () => {
    const options = { currency: "EUR", now: new Date(`${day}T20:00:00Z`) };
    const analytics = computeAnalytics(month, identity, {
      ...options,
      groupBy: "month",
      includeTransfers: false,
    });
    const report = incomeExpenseReport(month, identity, options);

    expect(analytics.totals.expenses).toBe(spending.expenses);
    expect(analytics.totals.income).toBe(spending.income);
    expect(report.totalExpenses).toBe(spending.expenses);
    expect(report.totalIncome).toBe(spending.income);
  });

  it("can still include transfers on request", () => {
    const withTransfers = computeAnalytics(month, identity, {
      currency: "EUR",
      now: new Date(`${day}T20:00:00Z`),
      groupBy: "month",
      includeTransfers: true,
    });
    expect(withTransfers.totals.expenses).toBe(930);
  });

  it("converts each amount from its own currency", () => {
    const mixed = [tx(-10, "Food"), tx(-10, "Food", { currency: "USD" })];
    const result = sumIncomeAndExpenses(mixed, (amount, currency) =>
      currency === "USD" ? amount * 0.5 : amount,
    );
    expect(result.expenses).toBe(15);
  });
});

describe("sourceCurrency", () => {
  it("prefers the original currency kept by the charts, else the stored one", () => {
    expect(sourceCurrency({ currency: "EUR", source_currency: "GBP" })).toBe(
      "GBP",
    );
    expect(sourceCurrency({ currency: "EUR" })).toBe("EUR");
  });
});
