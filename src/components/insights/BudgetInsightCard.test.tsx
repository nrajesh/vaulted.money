import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BudgetInsightCard, type BudgetInsight } from "./BudgetInsightCard";
import type { Budget } from "@/types/budgets";

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    formatCurrency: (amount: number) => `€${amount.toFixed(0)}`,
  }),
}));

const item = (status: BudgetInsight["status"]): BudgetInsight => ({
  budget: {
    id: "b1",
    category_name: "Groceries",
    frequency: "Monthly",
    target_amount: 330,
    currency: "EUR",
  } as unknown as Budget,
  spent: 408,
  percentage: 100,
  status,
  message: "€78 over budget",
});

const renderCard = (
  compact: boolean,
  expanded = false,
  status: BudgetInsight["status"] = "critical",
) => {
  const onToggleExpanded = vi.fn();
  const onEdit = vi.fn();
  render(
    <BudgetInsightCard
      item={item(status)}
      compact={compact}
      expanded={expanded}
      onToggleExpanded={onToggleExpanded}
      onEdit={onEdit}
    />,
  );
  return { onToggleExpanded, onEdit };
};

describe("BudgetInsightCard on a phone", () => {
  it("closed, shows name, amounts and a status word but not the long message", () => {
    renderCard(true);
    expect(screen.getByText("Groceries")).toBeInTheDocument();
    expect(screen.getByText(/Spent: €408/)).toBeInTheDocument();
    expect(screen.getByText(/of €330/)).toBeInTheDocument();
    // The status is words, not just colour.
    expect(screen.getByText("Over budget")).toBeInTheDocument();
    expect(screen.queryByText("€78 over budget")).not.toBeInTheDocument();
  });

  it("opens with a real button that says whether it is open", () => {
    const { onToggleExpanded } = renderCard(true);
    const toggle = screen.getByRole("button", {
      name: "Show details for Groceries",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(onToggleExpanded).toHaveBeenCalledTimes(1);
    expect(onToggleExpanded).toHaveBeenCalledWith("b1");
  });

  it("shows the message once opened", () => {
    renderCard(true, true);
    expect(screen.getByText("€78 over budget")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Hide details for Groceries" }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("opens on a tap anywhere on the card, but Edit only edits", () => {
    const { onToggleExpanded, onEdit } = renderCard(true);
    fireEvent.click(screen.getByText("Groceries"));
    expect(onToggleExpanded).toHaveBeenCalledTimes(1);
    expect(onEdit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Edit Groceries" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onToggleExpanded).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["warning", "Near limit"],
    ["good", "On track"],
  ] as const)("says %s in words", (status, word) => {
    renderCard(true, false, status);
    expect(screen.getByText(word)).toBeInTheDocument();
  });
});

describe("BudgetInsightCard from 768px", () => {
  it("shows the whole card, with no expand button, and a tap edits", () => {
    const { onEdit, onToggleExpanded } = renderCard(false);
    expect(screen.getByText("€78 over budget")).toBeInTheDocument();
    expect(screen.getByText("Monthly Budget")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /details for/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Groceries"));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onToggleExpanded).not.toHaveBeenCalled();
  });
});
