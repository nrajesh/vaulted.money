import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import BudgetsPage from "./Budgets";
import type { Budget } from "@/types/budgets";

/*
 * Select All then Delete used to delete at once, with no question and with the
 * Undo replaced by a second message. It now asks first (saying how many) and
 * hands every id to one batch delete, which gives one message with one Undo.
 */

const makeBudget = (n: number): Budget => ({
  id: `budget-${n}`,
  user_id: "home",
  category_id: `cat-${n}`,
  category_name: `Budget ${n}`,
  target_amount: 100,
  spent_amount: 0,
  currency: "EUR",
  start_date: "2026-01-01",
  end_date: null,
  frequency: "Monthly",
});
let budgets = [1, 2, 3, 4, 5].map(makeBudget);

const deleteBudget = vi.fn();
const deleteBudgets = vi.fn();

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({
    getBudgetsWithSpending: vi.fn().mockResolvedValue(budgets),
  }),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "home", currency: "EUR" } }),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    transactions: [],
    accounts: [],
    vendors: [],
    deleteBudget,
    deleteBudgets,
    hiddenBudgetIds: new Set<string>(),
  }),
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    convertBetweenCurrencies: (amount: number) => amount,
    formatCurrency: (amount: number) => String(amount),
    selectedCurrency: "EUR",
  }),
}));
vi.mock("@/components/budgets/AddEditBudgetDialog", () => ({
  AddEditBudgetDialog: () => null,
}));
vi.mock("@/components/budgets/SmartBudgetDialog", () => ({
  SmartBudgetDialog: () => null,
}));
vi.mock("@/components/budgets/BudgetSummary", () => ({
  BudgetSummary: () => null,
}));
vi.mock("@/components/layout/PageActionBar", () => ({
  PageActionBar: () => null,
}));
vi.mock("@/utils/haptics", () => ({
  lightHaptic: vi.fn(() => Promise.resolve()),
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <TooltipProvider>
        <BudgetsPage />
      </TooltipProvider>
    </MemoryRouter>,
  );

describe("Budgets bulk delete", () => {
  beforeEach(() => {
    deleteBudget.mockClear();
    deleteBudgets.mockClear();
  });

  it("asks first, names the count, and deletes every selected budget in one step", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Select all" }));
    await user.click(screen.getByRole("button", { name: /Delete \(5\)/ }));

    // Nothing is deleted until the question is answered.
    expect(deleteBudgets).not.toHaveBeenCalled();
    expect(
      await screen.findByRole("alertdialog", { name: "Delete 5 budgets?" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete 5 budgets" }));

    expect(deleteBudgets).toHaveBeenCalledTimes(1);
    expect(deleteBudgets.mock.calls[0][0].sort()).toEqual(
      budgets.map((b) => b.id).sort(),
    );
    expect(deleteBudget).not.toHaveBeenCalled();
  });

  it("deletes nothing when the question is cancelled", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Select all" }));
    await user.click(screen.getByRole("button", { name: /Delete \(5\)/ }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(deleteBudgets).not.toHaveBeenCalled();
  });

  it("pages a long list, and Select all takes only what is shown", async () => {
    budgets = Array.from({ length: 25 }, (_, n) => makeBudget(n + 1));
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Select all" }));
    expect(screen.getByRole("button", { name: /Delete \(20\)/ })).toBeVisible();
    expect(screen.queryByText("Budget 25")).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "Select all 25 budgets" }),
    );
    expect(screen.getByRole("button", { name: /Delete \(25\)/ })).toBeVisible();

    await user.click(screen.getByLabelText("Go to next page"));
    expect(screen.getByText("Budget 25")).toBeInTheDocument();
    budgets = [1, 2, 3, 4, 5].map(makeBudget);
  });
});
