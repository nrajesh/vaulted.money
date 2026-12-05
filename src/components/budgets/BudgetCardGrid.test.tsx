import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BudgetCardGrid } from "./BudgetCardGrid";
import type { Budget } from "@/types/budgets";

// The cards themselves are not under test: render just the name.
vi.mock("./BudgetCard", () => ({
  BudgetCard: ({ budget }: { budget: Budget }) => (
    <div data-swipe-card="">{budget.category_name}</div>
  ),
}));

const budgets = Array.from(
  { length: 14 },
  (_, i) =>
    ({ id: `b${i}`, category_name: `Budget ${i + 1}` }) as unknown as Budget,
);

const renderGrid = () =>
  render(
    <BudgetCardGrid
      budgets={budgets}
      isLoading={false}
      onEdit={() => {}}
      onDelete={() => {}}
    />,
  );

describe("BudgetCardGrid", () => {
  // Select All used to delete budgets on pages nobody had seen.
  it("shows every budget at once, with no paging controls", () => {
    renderGrid();
    for (const budget of budgets) {
      expect(screen.getByText(budget.category_name)).toBeInTheDocument();
    }
    expect(screen.queryByText(/Page \d+ of \d+/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /next page/i }),
    ).not.toBeInTheDocument();
  });

  it("does not turn pages on arrow keys or sideways swipes", () => {
    renderGrid();
    fireEvent.keyDown(document, { key: "ArrowRight" });
    fireEvent.touchStart(screen.getByText("Budget 1"), {
      targetTouches: [{ clientX: 260, clientY: 300 }],
    });
    fireEvent.touchEnd(screen.getByText("Budget 1"));
    expect(screen.getByText("Budget 1")).toBeInTheDocument();
    expect(screen.getByText("Budget 14")).toBeInTheDocument();
  });

  it("says so when there are no budgets", () => {
    render(
      <BudgetCardGrid
        budgets={[]}
        isLoading={false}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );
    expect(screen.getByText("No budgets found")).toBeInTheDocument();
  });
});
