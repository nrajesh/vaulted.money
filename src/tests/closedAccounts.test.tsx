import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ReportLayout from "@/pages/reports/ReportLayout";

/* A closed account leaves the reports unless it is asked for. */

const stubs = vi.hoisted(() => {
  const entry = (id: string, account: string) => ({
    id,
    account,
    date: "2026-01-05T12:00:00",
    amount: -10,
    vendor: "Shop",
    category: "Food",
    currency: "EUR",
  });
  return {
    data: {
      accounts: [
        { id: "a1", name: "Main", is_account: true, closed: false },
        { id: "a2", name: "Old", is_account: true, closed: true },
      ],
      vendors: [],
      categories: [],
      transactions: [entry("1", "Main"), entry("2", "Old")],
      scheduledTransactions: [],
    },
    filters: {
      searchTerm: "",
      selectedAccounts: [] as string[],
      selectedCategories: [],
      selectedSubCategories: [],
      selectedVendors: [],
      dateRange: undefined,
      excludeTransfers: false,
    },
    provider: { getBudgetsWithSpending: async () => [] },
    ledger: { activeLedger: { id: "l1", name: "Home" } },
  };
});
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => stubs.data,
}));
vi.mock("@/contexts/LedgerContext", () => ({ useLedger: () => stubs.ledger }));
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => stubs.provider,
}));
vi.mock("@/hooks/transactions/useTransactionFilters", () => ({
  useTransactionFilters: () => stubs.filters,
}));
vi.mock("@/components/filters/SearchFilterBar", () => ({
  SearchFilterBar: () => null,
}));

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ReportLayout title="Report" variant="simple" description="">
          {({ accounts, allTransactions, historicalFilteredTransactions }) => (
            <p data-testid="counted">
              {[
                accounts.map((a) => a.name),
                allTransactions.map((t) => t.account),
                historicalFilteredTransactions.map((t) => t.account),
              ].join(" | ")}
            </p>
          )}
        </ReportLayout>
      </MemoryRouter>
    </QueryClientProvider>,
  );
const counted = () => screen.getByTestId("counted").textContent;

describe("closed accounts in reports", () => {
  beforeEach(() => {
    localStorage.clear();
    stubs.filters.selectedAccounts = [];
    stubs.data.accounts[1].closed = true;
  });

  it("are left out until the switch is on, which is remembered", async () => {
    const { unmount } = show();
    expect(counted()).toBe("Main | Main | Main");
    await userEvent.click(
      screen.getByRole("switch", { name: "Include closed accounts" }),
    );
    expect(counted()).toBe("Main,Old | Main,Old | Main,Old");
    unmount();
    show();
    expect(counted()).toBe("Main,Old | Main,Old | Main,Old");
  });

  it("count when picked by name in the filter", () => {
    stubs.filters.selectedAccounts = ["old"];
    show();
    expect(counted()).toBe("Old | Main,Old | Old");
  });

  it("have no switch when no account is closed", () => {
    stubs.data.accounts[1].closed = false;
    show();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(counted()).toBe("Main,Old | Main,Old | Main,Old");
  });
});
