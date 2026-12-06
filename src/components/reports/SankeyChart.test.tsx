import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import SankeyChart from "./SankeyChart";

const width = vi.hoisted(() => ({ value: 400 }));

vi.mock("@/hooks/useElementWidth", () => ({
  useElementWidth: () => [() => undefined, width.value],
}));

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    formatCurrency: (value: number) => `$${value.toFixed(2)}`,
    convertBetweenCurrencies: (value: number) => value,
    selectedCurrency: "USD",
  }),
}));

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="sankey-chart">{children}</div>
  ),
  Sankey: () => null,
  Tooltip: () => null,
}));

const transactions = [
  {
    id: "1",
    date: "2026-01-01",
    amount: 3000,
    account: "Checking",
    vendor: "Employer",
    category: "Salary",
    currency: "USD",
  },
  {
    id: "2",
    date: "2026-01-02",
    amount: -900,
    account: "Checking",
    vendor: "Landlord",
    category: "Rent",
    currency: "USD",
  },
  {
    id: "3",
    date: "2026-01-03",
    amount: -120,
    account: "Checking",
    vendor: "Shop",
    category: "Groceries",
    currency: "USD",
  },
  {
    id: "4",
    date: "2026-01-04",
    amount: -50,
    account: "Checking",
    vendor: "Savings",
    category: "Transfer",
    currency: "USD",
  },
] as never;

const accounts = [{ name: "Checking" }] as never;

describe("SankeyChart", () => {
  it("shows a ranked list instead of the chart on a narrow screen", () => {
    width.value = 400;
    render(<SankeyChart transactions={transactions} accounts={accounts} />);
    expect(screen.queryByTestId("sankey-chart")).not.toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(4);
    // Biggest first, with plain names and the amount.
    expect(items[0]).toHaveTextContent("Salary to Checking");
    expect(items[0]).toHaveTextContent("$3000.00");
    expect(items[2]).toHaveTextContent("Checking to Groceries");
    // The transfer node is named in the app's language, not "Transfer Out".
    expect(items[3]).toHaveTextContent("Checking to Transfer out");
  });

  it("keeps the chart on a wide screen", () => {
    width.value = 900;
    render(<SankeyChart transactions={transactions} accounts={accounts} />);
    expect(screen.getByTestId("sankey-chart")).toBeInTheDocument();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
