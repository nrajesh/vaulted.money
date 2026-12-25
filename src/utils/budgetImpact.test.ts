import { describe, expect, it } from "vitest";
import type { Budget, Transaction } from "@/types/dataProvider";
import { getBudgetImpact } from "./budgetImpact";

const gift = {
  id: "t",
  user_id: "l",
  date: new Date(2026, 11, 10, 12).toISOString(),
  amount: -12000,
  currency: "INR",
  account: "NRO",
  vendor: "Amma",
  category: "Personal",
  sub_category: "Gift",
} as Transaction;

const budget = (overrides: Partial<Budget>) =>
  ({
    id: "b",
    user_id: "l",
    category_name: "Personal",
    target_amount: 100,
    currency: "EUR",
    frequency: "Monthly",
    start_date: "2026-01-01",
    end_date: null,
    ...overrides,
  }) as Budget;

// 100 rupees to the euro.
const convert = (amount: number, from: string, to: string) =>
  from === "INR" && to === "EUR" ? amount / 100 : amount;

const impact = (budgets: Budget[]) =>
  getBudgetImpact(gift, budgets, [], [], convert);

describe("getBudgetImpact", () => {
  const insurance = budget({
    sub_category_name: "Insurance",
    target_amount: 53,
  });
  const gifts = budget({ sub_category_name: "Gift", target_amount: 240 });

  it("uses the budget of the transaction's own sub-category", () => {
    expect(impact([insurance, gifts])?.name).toBe("Personal > Gift");
  });

  it("measures the amount in the budget's currency", () => {
    expect(impact([gifts])?.percent).toBe(50);
  });

  it("prefers the narrower budget over the whole category", () => {
    expect(impact([budget({ target_amount: 999 }), gifts])?.name).toBe(
      "Personal > Gift",
    );
  });

  it("says nothing when no budget covers the transaction", () => {
    expect(impact([insurance])).toBeNull();
  });
});
