import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { BudgetSummary } from "./BudgetSummary";
import type { Budget } from "@/types/budgets";

const budget = {
  id: "b1",
  category_name: "Groceries",
  target_amount: 4801.14,
  spent_amount: 0,
  currency: "EUR",
  frequency: "Monthly",
  start_date: "2026-01-01",
} as unknown as Budget;

/*
 * At Larger text on a 360px phone the three figures sat in three narrow
 * columns and an amount split mid-number ("€4,801 / .14"). On phones they
 * now stack as rows, and an amount never wraps.
 */
describe("BudgetSummary", () => {
  it("keeps every amount on one line", () => {
    render(<BudgetSummary budgets={[budget]} isLoading={false} />);
    // The budget and what is left of it are the same figure here.
    const amounts = screen.getAllByText(/4,801\.14/);
    expect(amounts).toHaveLength(2);
    for (const amount of amounts) {
      expect(amount).toHaveClass("whitespace-nowrap", "tabular-nums");
    }
  });
});
