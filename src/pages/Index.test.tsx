import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Transaction } from "@/types/dataProvider";
import Index from "./Index";

const overviewState = vi.hoisted(() => ({
  excludeTransfers: false,
  transactions: [] as unknown[],
  dateRange: undefined as { from: Date; to: Date } | undefined,
}));

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({ transactions: overviewState.transactions }),
}));

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    formatCurrency: (amount: number) => String(amount),
    convertBetweenCurrencies: (amount: number) => amount,
    selectedCurrency: "USD",
  }),
}));

vi.mock("@/hooks/transactions/useTransactionFilters", () => ({
  useTransactionFilters: () => ({
    searchTerm: "",
    selectedAccounts: [],
    selectedCategories: [],
    selectedSubCategories: [],
    selectedVendors: [],
    dateRange: overviewState.dateRange,
    excludeTransfers: overviewState.excludeTransfers,
    minAmount: undefined,
    maxAmount: undefined,
    transactionType: undefined,
  }),
}));

vi.mock("@/components/filters/SearchFilterBar", () => ({
  SearchFilterBar: () => null,
}));
vi.mock("@/components/dashboard/RunwayCard", () => ({
  RunwayCard: () => null,
}));
vi.mock("@/components/dashboard/BudgetStatusCard", () => ({
  BudgetStatusCard: () => null,
}));
vi.mock("@/components/dashboard/StackedCategoryChart", () => ({
  StackedCategoryChart: () => null,
}));
vi.mock("@/components/dashboard/RecentActivityFeed", () => ({
  RecentActivityFeed: () => null,
}));
vi.mock("@/components/dashboard/ConsolidatedMetricsCard", () => ({
  ConsolidatedMetricsCard: ({
    income,
    expenses,
    netWorth,
    period,
    note,
  }: {
    income: string;
    expenses: string;
    netWorth: string;
    period?: string;
    note?: string;
  }) => (
    <div data-testid="overview-metrics">
      {income}/{expenses}/{netWorth}
      <span data-testid="overview-period">{period}</span>
      <span data-testid="overview-note">{note}</span>
    </div>
  ),
}));

const makeTransaction = (
  id: string,
  amount: number,
  category: string,
): Transaction => ({
  id,
  user_id: "test-ledger",
  date: "2025-01-15",
  amount,
  currency: "USD",
  account: "Checking",
  vendor: "Example",
  category,
  created_at: "2025-01-15T12:00:00.000Z",
});

describe("Overview totals", () => {
  const transactions = () => [
    makeTransaction("income", 100, "Salary"),
    makeTransaction("expense", -40, "Food"),
    makeTransaction("transfer-in", 50, "Transfer"),
    makeTransaction("transfer-out", -25, "Transfer"),
    makeTransaction("uncategorized", 15, ""),
    {
      ...makeTransaction("kept-category", 30, "Other"),
      transfer_id: "pair-1",
    },
  ];

  it("leaves transfers out whether or not the exclude-transfers filter is on", () => {
    overviewState.transactions = transactions();

    overviewState.excludeTransfers = false;
    const { rerender } = render(<Index />);
    // Salary + unlabelled + the leg that kept its own category.
    expect(screen.getByTestId("overview-metrics")).toHaveTextContent(
      "145/40/105",
    );

    // The filter still decides which rows the list shows, not the totals.
    overviewState.excludeTransfers = true;
    rerender(<Index />);
    expect(screen.getByTestId("overview-metrics")).toHaveTextContent(
      "145/40/105",
    );
  });

  it("says which dates the figures cover and what they leave out", () => {
    overviewState.transactions = transactions();
    overviewState.dateRange = {
      from: new Date(2025, 0, 1),
      to: new Date(2025, 0, 31),
    };
    render(<Index />);
    expect(screen.getByTestId("overview-period")).toHaveTextContent(
      /1.*31.*2025/,
    );
    expect(screen.getByTestId("overview-note")).toHaveTextContent(
      "Transfers between your own accounts are not counted.",
    );
    overviewState.dateRange = undefined;
  });

  it("says so when no dates are chosen", () => {
    overviewState.transactions = transactions();
    render(<Index />);
    expect(screen.getByTestId("overview-period")).toHaveTextContent(
      "All dates",
    );
  });
});
