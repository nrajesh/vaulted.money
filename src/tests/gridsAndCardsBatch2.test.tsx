import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BudgetCardGrid } from "@/components/budgets/BudgetCardGrid";
import { SearchFilterBar } from "@/components/filters/SearchFilterBar";
import type { Budget } from "@/types/budgets";

/*
 * Space audit, batch 2 (grids and cards). Layout cannot be measured in jsdom,
 * so these tests pin what the layout depends on: goal cards sit closed until
 * their own button opens them, "Collapse all" closes them together, and the
 * Transactions layout switch lives in the filter row beside Reset. The heights
 * themselves are measured by scripts/check-grid-gaps.mjs.
 */

vi.mock("@/utils/haptics", () => ({
  lightHaptic: vi.fn(() => Promise.resolve()),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({ accounts: [] }),
}));
vi.mock("@/hooks/transactions/useTransactionFilters", () => ({
  useTransactionFilters: () => ({
    excludeTransfers: false,
    setExcludeTransfers: vi.fn(),
    setRawSearchQuery: vi.fn(),
    handleResetFilters: vi.fn(),
  }),
}));
vi.mock("@/components/filters/TransactionSearchBox", () => ({
  // The toolbar row is what these tests are about: switch, then Reset.
  TransactionSearchBox: ({
    toolbar,
  }: {
    toolbar?: { leading: React.ReactNode; end: React.ReactNode };
  }) => (
    <div>
      <div>search box</div>
      {toolbar && (
        <div className="justify-between">
          {toolbar.leading}
          {toolbar.end}
        </div>
      )}
    </div>
  ),
}));
vi.mock("@/contexts/ThemeContext", () => ({
  useTheme: () => ({ isFinancialPulse: false }),
}));

const spending: Budget = {
  id: "budget-food",
  user_id: "user1",
  category_id: "cat-food",
  category_name: "Groceries",
  target_amount: 400,
  spent_amount: 120,
  currency: "USD",
  start_date: "2026-11-01",
  end_date: null,
  frequency: "Monthly",
};

const goal = (id: string, name: string): Budget => ({
  ...spending,
  id,
  category_name: name,
  is_goal: true,
  target_date: "2027-06-30",
  goal_context: `${name} context`,
});

const renderGrid = () =>
  render(
    <MemoryRouter>
      <TooltipProvider>
        <BudgetCardGrid
          budgets={[spending, goal("g1", "Holiday fund"), goal("g2", "House")]}
          isLoading={false}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      </TooltipProvider>
    </MemoryRouter>,
  );

const toggle = (name: string, shown: boolean) =>
  screen.getByRole("button", {
    name: new RegExp(`${shown ? "Hide" : "Show"} details for ${name}`),
  });

describe("expandable goal cards (Budgets)", () => {
  it("shows a goal closed: name, amounts and bar, with Edit and Delete still in reach", () => {
    renderGrid();
    expect(screen.getByText("Holiday fund")).toBeInTheDocument();
    expect(screen.getAllByText(/^Saved:/)).toHaveLength(2);
    const closed = toggle("Holiday fund", false);
    expect(closed).toHaveAttribute("aria-expanded", "false");
    // Nothing to control while the details are not in the page.
    expect(closed).not.toHaveAttribute("aria-controls");
    // The tall parts wait in the details.
    expect(screen.queryByText("Pace 0%")).not.toBeInTheDocument();
    expect(screen.queryByText(/Context:/)).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Edit budget" }).length,
    ).toBeGreaterThan(0);
  });

  it("opens and closes with a real button, and leaves the other goal alone", async () => {
    const user = userEvent.setup();
    renderGrid();
    await user.click(toggle("Holiday fund", false));
    const open = toggle("Holiday fund", true);
    expect(open).toHaveAttribute("aria-expanded", "true");
    expect(open).toHaveAttribute("aria-controls");
    expect(screen.getByText(/Holiday fund context/)).toBeInTheDocument();
    expect(screen.queryByText(/House context/)).not.toBeInTheDocument();
    await user.click(open);
    expect(screen.queryByText(/Holiday fund context/)).not.toBeInTheDocument();
  });

  it("offers Collapse all only while a card is open, and closes every card", async () => {
    const user = userEvent.setup();
    renderGrid();
    expect(
      screen.queryByRole("button", { name: "Collapse all" }),
    ).not.toBeInTheDocument();
    await user.click(toggle("Holiday fund", false));
    await user.click(toggle("House", false));
    await user.click(screen.getByRole("button", { name: "Collapse all" }));
    expect(screen.queryByText(/context/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Collapse all" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the grid items-start so an open card does not stretch its row", () => {
    const { container } = renderGrid();
    expect(container.querySelector(".grid")!.className).toContain(
      "items-start",
    );
  });
});

describe("SearchFilterBar trailing control (Transactions layout switch)", () => {
  it("puts the control in the same row as Exclude transfers and Reset", () => {
    render(<SearchFilterBar trailing={<button type="button">Table</button>} />);
    const reset = screen.getByRole("button", { name: /Reset/ });
    const table = screen.getByRole("button", { name: "Table" });
    const row = screen
      .getByText("Exclude transfers")
      .closest(".justify-between")!;
    expect(row).toContainElement(table);
    expect(row).toContainElement(reset);
    expect(within(row as HTMLElement).getAllByRole("button")).toHaveLength(2);
  });

  it("renders as before without a trailing control", () => {
    render(<SearchFilterBar />);
    expect(screen.getByRole("button", { name: /Reset/ })).toBeInTheDocument();
  });
});
