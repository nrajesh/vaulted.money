import { describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { SpendingPieChart } from "@/components/charts/SpendingPieChart";
import { EntityBreakdownTable } from "@/components/charts/EntityBreakdownTable";
import TrendsAndAnalytics from "@/components/reports/TrendsAndAnalytics";
import type { Transaction } from "@/data/finance-data";
import { OTHER_SLICE } from "@/utils/pieSlices";

// jsdom has no layout, so Recharts' ResponsiveContainer would draw nothing.
vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  const React = await import("react");
  return {
    ...actual,
    ResponsiveContainer: ({
      children,
    }: {
      children: ReactElement<{ width?: number; height?: number }>;
    }) => React.cloneElement(children, { width: 800, height: 300 }),
  };
});

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    formatCurrency: (amount: number) => `€${amount.toFixed(2)}`,
    convertBetweenCurrencies: (amount: number) => amount,
    selectedCurrency: "EUR",
  }),
}));
vi.mock("@/components/theme-provider", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}));
vi.mock("@/contexts/ThemeContext", () => ({
  useTheme: () => ({ isFinancialPulse: false }),
}));

const tx = (index: number, overrides: Partial<Transaction> = {}): Transaction =>
  ({
    id: `t${index}`,
    date: "2026-03-10",
    account: "Checking",
    vendor: `Payee ${index}`,
    category: `Category ${index}`,
    amount: -10,
    currency: "EUR",
    remarks: "",
    ...overrides,
  }) as Transaction;

/** 30 categories, one big and the rest small: the case from a 5-year range. */
const manyCategories = (): Transaction[] => [
  tx(0, { category: "Housing", amount: -5000 }),
  tx(1, { category: "Groceries", amount: -2000 }),
  ...Array.from({ length: 28 }, (_, i) =>
    tx(i + 2, { category: `Small ${i + 1}`, amount: -(40 - i) }),
  ),
];

const range = { from: new Date(2021, 11, 6), to: new Date(2026, 11, 6) };

describe("SpendingPieChart with many categories", () => {
  it("draws a handful of slices, not one per category", () => {
    const { container } = render(
      <SpendingPieChart
        transactions={manyCategories()}
        currentRange={range}
        entityType="category"
        onEntitySelect={() => {}}
        selectedEntity={null}
      />,
    );
    const slices = container.querySelectorAll(".recharts-pie-sector");
    expect(slices.length).toBeGreaterThan(1);
    expect(slices.length).toBeLessThanOrEqual(9);
    // Colours are not reused between visible slices.
    const fills = [...container.querySelectorAll(".recharts-pie-sector path")]
      .map((p) => p.getAttribute("fill"))
      .filter(Boolean);
    expect(new Set(fills).size).toBe(fills.length);
  });

  it("says the year at both ends of a five-year range", () => {
    render(
      <SpendingPieChart
        transactions={manyCategories()}
        currentRange={range}
        entityType="category"
        onEntitySelect={() => {}}
        selectedEntity={null}
      />,
    );
    expect(screen.getByText("Dec 2021 – Dec 2026")).toBeInTheDocument();
  });

  it("shows the whole total in the middle, small categories included", () => {
    const list = manyCategories();
    const total = list.reduce((sum, t) => sum + Math.abs(t.amount), 0);
    render(
      <SpendingPieChart
        transactions={list}
        currentRange={range}
        entityType="category"
        onEntitySelect={() => {}}
        selectedEntity={null}
      />,
    );
    expect(screen.getByText(`€${total.toFixed(2)}`)).toBeInTheDocument();
  });

  it("shows Other in the middle when it is selected", () => {
    const list = manyCategories();
    // Every small category is under 2% of the total, so all of them are in Other.
    const smallTotal = list
      .slice(2)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    render(
      <SpendingPieChart
        transactions={list}
        currentRange={range}
        entityType="category"
        onEntitySelect={() => {}}
        selectedEntity={OTHER_SLICE}
      />,
    );
    expect(screen.getByText("Other")).toBeInTheDocument();
    expect(screen.getByText(`€${smallTotal.toFixed(2)}`)).toBeInTheDocument();
  });
});

describe("EntityBreakdownTable with an Other slice", () => {
  const renderTable = (selected: string | null) => {
    const onSelect = vi.fn();
    render(
      <EntityBreakdownTable
        transactions={manyCategories()}
        entityType="category"
        onEntityTypeChange={() => {}}
        selectedEntity={selected}
        onEntitySelect={onSelect}
        showSliceColors
      />,
    );
    return onSelect;
  };

  it("lists every category and gives the named ones a colour dot", () => {
    renderTable(null);
    expect(screen.getAllByRole("button", { name: /Small \d+/ }).length).toBe(
      28,
    );
    const housing = screen.getByRole("button", { name: /Housing/ });
    expect(housing.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it("lists what Other holds, with a way back", () => {
    renderTable(OTHER_SLICE);
    expect(screen.getByText("Other")).toBeInTheDocument();
    // Housing and Groceries have their own slices, so they are not in Other.
    expect(screen.queryByText("Housing")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Small \d+/ }).length).toBe(
      28,
    );
    expect(screen.getByRole("button", { name: "Go back" })).toBeInTheDocument();
  });

  it("gives a real category called Other its own colour, not the grey one", () => {
    render(
      <EntityBreakdownTable
        transactions={[
          tx(0, { category: "Other", amount: -5000 }),
          ...manyCategories().slice(1),
        ]}
        entityType="category"
        onEntityTypeChange={() => {}}
        selectedEntity={null}
        onEntitySelect={() => {}}
        showSliceColors
      />,
    );
    const dot = screen
      .getByRole("button", { name: /^Other/ })
      .querySelector<HTMLElement>('[aria-hidden="true"]');
    expect(dot?.style.backgroundColor).not.toBe("");
    // #64748b is the grey of the grouped slice.
    expect(dot?.style.backgroundColor).not.toBe("rgb(100, 116, 139)");
  });

  it("falls back to the full list when an old Other selection no longer applies", () => {
    render(
      <EntityBreakdownTable
        transactions={[tx(0, { amount: -50 }), tx(1, { amount: -50 })]}
        entityType="category"
        onEntityTypeChange={() => {}}
        selectedEntity={OTHER_SLICE}
        onEntitySelect={() => {}}
        showSliceColors
      />,
    );
    expect(screen.getByText("Category 0")).toBeInTheDocument();
    expect(screen.queryByText(/No data for this view/)).not.toBeInTheDocument();
  });

  it("keeps working when the selected item is chosen from the list", () => {
    function Harness() {
      const [selected, setSelected] = useState<string | null>(OTHER_SLICE);
      return (
        <EntityBreakdownTable
          transactions={manyCategories()}
          entityType="category"
          onEntityTypeChange={() => {}}
          selectedEntity={selected}
          onEntitySelect={setSelected}
          showSliceColors
        />
      );
    }
    render(<Harness />);
    screen.getByRole("button", { name: /Small 20/ }).click();
    // Now looking inside that category, like any other category.
    expect(screen.getAllByText("Small 20").length).toBeGreaterThan(0);
  });
});

describe("TrendsAndAnalytics (Simple Reports)", () => {
  const month = (m: number, amount: number, extra: Partial<Transaction> = {}) =>
    tx(m * 10, {
      date: `2026-${String(m).padStart(2, "0")}-10`,
      amount,
      ...extra,
    });

  it("says so when there is nothing to chart", () => {
    render(<TrendsAndAnalytics transactions={[]} budgets={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      /No income or spending in this period/,
    );
  });

  it("ignores a month that holds only transfers", () => {
    render(
      <TrendsAndAnalytics
        transactions={[month(5, -50, { category: "Transfer" })]}
        budgets={[]}
      />,
    );
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("keeps a transfer-only month between two busy months as a zero point", () => {
    render(
      <TrendsAndAnalytics
        transactions={[
          month(9, 500),
          month(10, -50, { category: "Transfer" }),
          month(11, -120),
        ]}
        budgets={[]}
      />,
    );
    // Header row plus three months in the screen-reader table.
    expect(screen.getAllByRole("row")).toHaveLength(4);
  });

  it("draws bars and explains itself when only one month has data", () => {
    const { container } = render(
      <TrendsAndAnalytics
        transactions={[month(11, 500), month(11, -120)]}
        budgets={[]}
      />,
    );
    expect(container.querySelectorAll(".recharts-bar-rectangle").length).toBe(
      2,
    );
    expect(container.querySelector(".recharts-area")).toBeNull();
    expect(
      screen.getByText(/Only one month falls in this period/),
    ).toBeInTheDocument();
  });

  it("draws the trend areas once there are two months", () => {
    const { container } = render(
      <TrendsAndAnalytics
        transactions={[month(10, 500), month(11, -120)]}
        budgets={[]}
      />,
    );
    expect(container.querySelectorAll(".recharts-area").length).toBe(2);
    expect(screen.queryByText(/Only one month/)).not.toBeInTheDocument();
  });

  it("still gives screen readers the monthly numbers as a table", () => {
    render(
      <TrendsAndAnalytics
        transactions={[month(11, 500), month(11, -120)]}
        budgets={[]}
      />,
    );
    const table = screen.getByRole("table");
    expect(within(table).getByText("€500.00")).toBeInTheDocument();
    cleanup();
  });
});

describe("EntityBreakdownTable proportion bars", () => {
  it("draws a decorative bar per row, as wide as the row's share", () => {
    render(
      <EntityBreakdownTable
        transactions={manyCategories()}
        entityType="category"
        onEntityTypeChange={() => {}}
        selectedEntity={null}
        onEntitySelect={() => {}}
      />,
    );
    const rows = screen.getAllByRole("button", { name: /Small \d+|Housing/ });
    const bars = screen.getAllByTestId("breakdown-bar");
    expect(bars.length).toBeGreaterThanOrEqual(rows.length);
    for (const bar of bars) {
      expect(bar).toHaveAttribute("aria-hidden", "true");
      const fill = bar.firstElementChild as HTMLElement;
      const width = parseFloat(fill.style.width);
      expect(width).toBeGreaterThan(0);
      expect(width).toBeLessThanOrEqual(100);
    }
  });
});
