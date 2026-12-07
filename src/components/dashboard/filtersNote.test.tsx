import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { RunwayCard } from "./RunwayCard";
import { BudgetStatusCard } from "./BudgetStatusCard";

vi.mock("@/hooks/dashboard/useFinancialRunway", () => ({
  useFinancialRunway: () => ({
    runwayMonths: 12,
    isInfinite: false,
    netCashFlow: -100,
    monthlyFixed: { expenses: -50 },
    monthlyDiscretionary: { expenses: -50 },
    totalSavings: 1200,
  }),
}));

vi.mock("@/hooks/dashboard/useBudgetStatus", () => ({
  useBudgetStatus: () => ({
    totalBudget: 500,
    totalSpent: 200,
    percentage: 40,
    hasBudgets: true,
    isLoading: false,
  }),
}));

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({ formatCurrency: (amount: number) => String(amount) }),
}));

// These two cards describe the whole ledger and its budgets, so the filter
// chips above them never change them. The cards must say so, or a changed
// total just below them reads as a bug in these two.
describe("Overview cards that ignore the filters", () => {
  it("the runway card says the filters do not change it", () => {
    render(<RunwayCard />);
    expect(
      screen.getByText("Not changed by the filters above."),
    ).toBeInTheDocument();
  });

  it("the budget card says the filters do not change it", () => {
    render(
      <MemoryRouter>
        <BudgetStatusCard />
      </MemoryRouter>,
    );
    expect(
      screen.getByText(/Not changed by the filters above\./),
    ).toBeInTheDocument();
  });
});
