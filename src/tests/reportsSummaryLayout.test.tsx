import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ConsolidatedMetricsCard } from "@/components/dashboard/ConsolidatedMetricsCard";
import NetWorthStatement from "@/components/reports/NetWorthStatement";
import IncomeExpenseSummary from "@/components/reports/IncomeExpenseSummary";

/*
 * Batch 3 of the space audit: reports and summary tiles. jsdom does no
 * layout, so these check the classes that make the gap (the real heights
 * were measured in a browser at 360, 390, 768 and 1280px and are in the pull
 * request).
 */

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    formatCurrency: (value: number) => `€${value.toFixed(2)}`,
    convertBetweenCurrencies: (value: number) => value,
    selectedCurrency: "EUR",
  }),
}));

vi.mock("@/hooks/transactions/useTransactionFilters", () => ({
  useTransactionFilters: () => ({ dateRange: undefined }),
}));

vi.mock("@/components/PeriodNote", () => ({ PeriodNote: () => null }));

const hasClass = (el: Element, name: string) => el.classList.contains(name);

describe("Overview figures", () => {
  it("shows three 44px rows on a phone, with no dividers between them", () => {
    const { getByTestId } = render(
      <ConsolidatedMetricsCard netWorth="€1" income="€2" expenses="€3" />,
    );
    const list = getByTestId("overview-figures");
    expect(hasClass(list, "divide-y")).toBe(false);
    expect(list.children).toHaveLength(3);
    for (const row of Array.from(list.children)) {
      expect(hasClass(row, "min-h-11")).toBe(true);
      // Label left, figure right; the figure wraps under the label at Larger
      // text instead of being cut off.
      expect(hasClass(row, "justify-between")).toBe(true);
      expect(hasClass(row, "flex-wrap")).toBe(true);
      const figure = row.lastElementChild!;
      expect(hasClass(figure, "whitespace-nowrap")).toBe(true);
      expect(hasClass(figure, "tabular-nums")).toBe(true);
    }
  });
});

describe("Net worth statement figures", () => {
  const renderStatement = () =>
    render(
      <NetWorthStatement
        transactions={[]}
        allTransactions={[]}
        accounts={[]}
      />,
    );

  it("is one card with three 44px rows, not a card inside a card", () => {
    const { getByTestId } = renderStatement();
    const list = getByTestId("net-worth-figures");
    expect(list.children).toHaveLength(3);
    // Cards are the rounded, bordered ThemedCard; none sits inside the list.
    expect(list.querySelectorAll(".rounded-xl")).toHaveLength(0);
    for (const row of Array.from(list.children)) {
      expect(hasClass(row, "min-h-11")).toBe(true);
      expect(hasClass(row.lastElementChild!, "whitespace-nowrap")).toBe(true);
      expect(hasClass(row.lastElementChild!, "tabular-nums")).toBe(true);
    }
  });

  it("keeps the three figures and their labels", () => {
    const { getByText } = renderStatement();
    expect(getByText("Total assets")).toBeTruthy();
    expect(getByText("Total liabilities")).toBeTruthy();
    expect(getByText(/Net worth/, { selector: "span" })).toBeTruthy();
  });
});

describe("Income and expense summary", () => {
  it("stacks Income over Expenses instead of two half-width columns", () => {
    const { getByTestId } = render(
      <MemoryRouter>
        <IncomeExpenseSummary
          transactions={
            [
              {
                id: "1",
                date: "2026-01-01",
                amount: 100,
                account: "A",
                vendor: "V",
                category: "Salary",
                currency: "EUR",
              },
              {
                id: "2",
                date: "2026-01-02",
                amount: -40,
                account: "A",
                vendor: "V",
                category: "Rent",
                currency: "EUR",
              },
            ] as never
          }
          budgets={[]}
        />
      </MemoryRouter>,
    );
    const sections = getByTestId("income-expense-sections");
    expect(sections.className).not.toMatch(/grid-cols-2/);
    const headings = Array.from(sections.querySelectorAll("h3")).map(
      (h) => h.textContent,
    );
    expect(headings).toEqual(["Income", "Expenses"]);
  });
});
