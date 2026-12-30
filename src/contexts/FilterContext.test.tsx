import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { FilterProvider, useFilter } from "@/contexts/FilterContext";
import { useTransactionFilters } from "@/hooks/transactions/useTransactionFilters";
import { useLocalTransactionFilters } from "@/hooks/transactions/useLocalTransactionFilters";
import { ACCOUNTS_CLEARED_KEY, FILTER_LEDGER_KEY } from "@/utils/filterStorage";

// The ledger the app has open; tests change it to switch ledgers.
const ledgerState: { activeLedger: { id: string } | null } = {
  activeLedger: { id: "home" },
};

vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ledgerState,
}));

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    transactions: [],
    accounts: [],
    isLoadingTransactions: false,
    isLoadingAccounts: false,
  }),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <FilterProvider>{children}</FilterProvider>
);

/** Applies a search the way the search box does: several filters at once. */
const applySearch = (filters: ReturnType<typeof useFilter>) => {
  filters.setSearchTerm("coffee");
  filters.setRawSearchQuery("coffee");
  filters.setSelectedCategories(["groceries"]);
  filters.setSelectedAccounts(["joint-checking"]);
  filters.setMinAmount(20);
  filters.setLimit(5);
  filters.setSortOrder("largest");
  filters.setTransactionType("expense");
  filters.setExcludeTransfers(true);
  filters.setDateRange(undefined);
};

/** Another ledger starts on this month; Reset shows all time. */
const expectCleared = (
  filters: ReturnType<typeof useFilter>,
  dates: "this month" | "all time" = "this month",
) => {
  expect(filters.searchTerm).toBe("");
  expect(filters.rawSearchQuery).toBe("");
  expect(filters.selectedCategories).toEqual([]);
  expect(filters.selectedAccounts).toEqual([]);
  expect(filters.minAmount).toBeUndefined();
  expect(filters.limit).toBeUndefined();
  expect(filters.sortOrder).toBeUndefined();
  expect(filters.transactionType).toBeUndefined();
  expect(filters.excludeTransfers).toBe(false);
  if (dates === "all time") expect(filters.dateRange).toBeUndefined();
  else expect(filters.dateRange?.from).toBeInstanceOf(Date);
};

describe("FilterProvider: search and filters per ledger", () => {
  beforeEach(() => {
    localStorage.clear();
    ledgerState.activeLedger = { id: "home" };
  });

  it("keeps the search when the user moves to another screen", () => {
    const ApplyScreen = () => {
      const filters = useFilter();
      const navigate = useNavigate();
      return (
        <button
          onClick={() => {
            applySearch(filters);
            navigate("/charts");
          }}
        >
          apply
        </button>
      );
    };
    const ChartsScreen = () => {
      const { searchTerm, selectedCategories, limit, sortOrder } = useFilter();
      return (
        <p>{[searchTerm, ...selectedCategories, limit, sortOrder].join(" ")}</p>
      );
    };

    render(
      <MemoryRouter initialEntries={["/transactions"]}>
        <FilterProvider>
          <Routes>
            <Route path="/transactions" element={<ApplyScreen />} />
            <Route path="/charts" element={<ChartsScreen />} />
          </Routes>
        </FilterProvider>
      </MemoryRouter>,
    );

    act(() => screen.getByRole("button", { name: "apply" }).click());
    expect(screen.getByText("coffee groceries 5 largest")).toBeInTheDocument();
  });

  it("keeps every filter, all time included, after a reload", () => {
    const first = renderHook(() => useFilter(), { wrapper });
    act(() => applySearch(first.result.current));
    first.unmount();

    const { result } = renderHook(() => useFilter(), { wrapper });
    expect(result.current.searchTerm).toBe("coffee");
    expect(result.current.selectedCategories).toEqual(["groceries"]);
    expect(result.current.minAmount).toBe(20);
    expect(result.current.limit).toBe(5);
    expect(result.current.sortOrder).toBe("largest");
    expect(result.current.transactionType).toBe("expense");
    expect(result.current.excludeTransfers).toBe(true);
    expect(result.current.dateRange).toBeUndefined();
  });

  it("clears the search when the apps switch ledger without a reload", () => {
    const { result, rerender } = renderHook(() => useFilter(), { wrapper });
    act(() => applySearch(result.current));
    expect(result.current.limit).toBe(5);

    ledgerState.activeLedger = { id: "freelance" };
    rerender();

    expectCleared(result.current);
    expect(localStorage.getItem(FILTER_LEDGER_KEY)).toBe("freelance");
    expect(localStorage.getItem("filter_limit")).toBeNull();
  });

  it("clears the saved search when the web app reloads into another ledger", () => {
    const first = renderHook(() => useFilter(), { wrapper });
    act(() => applySearch(first.result.current));
    first.unmount();

    ledgerState.activeLedger = { id: "freelance" };
    const { result } = renderHook(() => useFilter(), { wrapper });
    expectCleared(result.current);
  });

  it("keeps the search while the ledger is still loading after a reload", () => {
    const first = renderHook(() => useFilter(), { wrapper });
    act(() => applySearch(first.result.current));
    first.unmount();

    ledgerState.activeLedger = null;
    const { result, rerender } = renderHook(() => useFilter(), { wrapper });
    ledgerState.activeLedger = { id: "home" };
    rerender();
    expect(result.current.searchTerm).toBe("coffee");
    expect(result.current.limit).toBe(5);
  });

  it("clears filters saved before they were tied to a ledger", () => {
    // They may be another ledger's: the old ledger switch cleared them, and
    // the first ledger opened after the update must not inherit them.
    localStorage.setItem("filter_selectedAccounts", '["business-card"]');
    localStorage.setItem("filter_minAmount", "20");
    const { result } = renderHook(() => useFilter(), { wrapper });
    expect(result.current.selectedAccounts).toEqual([]);
    expect(result.current.minAmount).toBeUndefined();
    expect(localStorage.getItem(FILTER_LEDGER_KEY)).toBe("home");
  });

  it("Reset clears the search for every screen", () => {
    const { result } = renderHook(
      () => ({ shared: useFilter(), actions: useTransactionFilters() }),
      { wrapper },
    );
    act(() => applySearch(result.current.shared));
    act(() => result.current.actions.handleResetFilters());
    expectCleared(result.current.shared, "all time");
    // All time and all accounts, and the smart picks stay away.
    expect(result.current.shared.dateRange).toBeUndefined();
    expect(localStorage.getItem(ACCOUNTS_CLEARED_KEY)).toBe("true");
  });
});

describe("useLocalTransactionFilters: Scheduled transactions' own search", () => {
  beforeEach(() => {
    localStorage.clear();
    ledgerState.activeLedger = { id: "home" };
  });

  const useBoth = () => ({
    shared: useFilter(),
    page: useLocalTransactionFilters("scheduled"),
  });

  it("keeps its search when the user leaves the screen and comes back", () => {
    const first = renderHook(useBoth, { wrapper });
    act(() => {
      first.result.current.page.setSelectedVendors(["landlord"]);
      first.result.current.page.setMaxAmount(900);
    });
    first.unmount();

    const { result } = renderHook(useBoth, { wrapper });
    expect(result.current.page.selectedVendors).toEqual(["landlord"]);
    expect(result.current.page.maxAmount).toBe(900);
    // Its own set: the shared filters are untouched.
    expect(result.current.shared.selectedVendors).toEqual([]);
  });

  it("starts empty in another ledger", () => {
    const first = renderHook(useBoth, { wrapper });
    act(() => first.result.current.page.setSelectedVendors(["landlord"]));
    first.unmount();

    ledgerState.activeLedger = { id: "freelance" };
    renderHook(() => useFilter(), { wrapper }).unmount();

    const { result } = renderHook(useBoth, { wrapper });
    expect(result.current.page.selectedVendors).toEqual([]);
  });

  it("is not saved without a name", () => {
    const { result } = renderHook(() => useLocalTransactionFilters(), {
      wrapper,
    });
    act(() => result.current.setSelectedVendors(["landlord"]));
    expect(
      Object.keys(localStorage).filter((key) => key.startsWith("filter_page_")),
    ).toEqual([]);
  });
});

describe("filters set by a tap elsewhere", () => {
  beforeEach(() => {
    localStorage.clear();
    ledgerState.activeLedger = { id: "home" };
  });

  const tap = (filters: ReturnType<typeof useFilter>, account: string) => {
    filters.startReference();
    filters.setSelectedAccounts([account]);
    filters.setSelectedCategories([]);
  };

  it("goes back to the filters from before", () => {
    const { result } = renderHook(() => useFilter(), { wrapper });
    act(() => applySearch(result.current));
    act(() => tap(result.current, "savings"));
    expect(result.current.isReference).toBe(true);
    expect(result.current.selectedAccounts).toEqual(["savings"]);
    act(() => result.current.leaveReference());
    expect(result.current.isReference).toBe(false);
    expect(result.current.selectedAccounts).toEqual(["joint-checking"]);
    expect(result.current.selectedCategories).toEqual(["groceries"]);
    expect(result.current.dateRange).toBeUndefined();
  });

  it("goes back past a second tap, but not past a change made by hand", () => {
    const { result } = renderHook(() => useFilter(), { wrapper });
    act(() => applySearch(result.current));
    act(() => tap(result.current, "savings"));
    act(() => tap(result.current, "wallet"));
    act(() => result.current.leaveReference());
    expect(result.current.selectedAccounts).toEqual(["joint-checking"]);

    act(() => tap(result.current, "savings"));
    act(() => result.current.setSelectedVendors(["baker"]));
    act(() => tap(result.current, "wallet"));
    act(() => result.current.leaveReference());
    expect(result.current.selectedAccounts).toEqual(["savings"]);
    expect(result.current.selectedVendors).toEqual(["baker"]);
  });

  it("survives a reload, and ends with Reset", () => {
    const first = renderHook(() => useFilter(), { wrapper });
    act(() => first.result.current.setSelectedAccounts(["joint-checking"]));
    act(() => tap(first.result.current, "savings"));
    first.unmount();
    const { result } = renderHook(() => useTransactionFilters(), { wrapper });
    expect(result.current.isReference).toBe(true);
    act(() => result.current.handleResetFilters());
    expect(result.current.isReference).toBe(false);
  });
});
