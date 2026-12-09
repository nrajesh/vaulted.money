import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { LocalFilterState } from "@/hooks/transactions/useLocalTransactionFilters";
import { ScheduledSearchFilterBar } from "./ScheduledSearchFilterBar";
import { hasAnyFilter } from "./hasAnyFilter";

// The real box needs the whole transactions context; only the slot matters here.
vi.mock("@/components/filters/TransactionSearchBox", () => ({
  TransactionSearchBox: ({ trailing }: { trailing?: ReactNode }) => (
    <div data-testid="search-row">
      <input role="combobox" aria-label="Search" />
      {trailing}
    </div>
  ),
}));

const emptyFilters = (
  overrides: Partial<LocalFilterState> = {},
): LocalFilterState =>
  ({
    searchTerm: "",
    rawSearchQuery: "",
    selectedAccounts: [],
    selectedCategories: [],
    selectedSubCategories: [],
    selectedVendors: [],
    // The page's default: an empty range, not "no range".
    dateRange: { from: undefined, to: undefined },
    excludeTransfers: false,
    minAmount: undefined,
    maxAmount: undefined,
    limit: undefined,
    sortOrder: undefined,
    transactionType: undefined,
    handleResetFilters: vi.fn(),
    ...overrides,
  }) as unknown as LocalFilterState;

describe("ScheduledSearchFilterBar", () => {
  it("has no Reset row or button while nothing is filtered", () => {
    render(<ScheduledSearchFilterBar filterState={emptyFilters()} />);
    expect(screen.queryByRole("button", { name: "Reset" })).toBeNull();
    // Reset used to sit alone on a row of its own under the search box.
    expect(screen.getByTestId("search-row").nextElementSibling).toBeNull();
  });

  it("puts a named Reset icon in the search row once a filter is set, and clears on tap", async () => {
    const filters = emptyFilters({ transactionType: "expense" });
    render(<ScheduledSearchFilterBar filterState={filters} />);
    const reset = screen.getByRole("button", { name: "Reset" });
    expect(screen.getByTestId("search-row")).toContainElement(reset);
    expect(reset.className).toContain("h-11");
    expect(reset.className).toContain("w-11");
    await userEvent.click(reset);
    expect(filters.handleResetFilters).toHaveBeenCalledTimes(1);
  });

  it("counts every kind of filter, but not the empty default range", () => {
    expect(hasAnyFilter(emptyFilters())).toBe(false);
    expect(hasAnyFilter(emptyFilters({ searchTerm: "rent" }))).toBe(true);
    expect(hasAnyFilter(emptyFilters({ selectedVendors: ["acme"] }))).toBe(
      true,
    );
    expect(
      hasAnyFilter(
        emptyFilters({ dateRange: { from: new Date(), to: undefined } }),
      ),
    ).toBe(true);
    expect(hasAnyFilter(emptyFilters({ minAmount: 5 }))).toBe(true);
    expect(hasAnyFilter(emptyFilters({ limit: 10 }))).toBe(true);
  });

  it("keeps the reference chip on its own line only while it applies", () => {
    const { rerender } = render(
      <ScheduledSearchFilterBar filterState={emptyFilters()} />,
    );
    expect(screen.queryByText("Filtered by reference")).toBeNull();
    rerender(
      <ScheduledSearchFilterBar filterState={emptyFilters()} targetId="abc" />,
    );
    expect(screen.getByText("Filtered by reference")).toBeVisible();
  });
});
