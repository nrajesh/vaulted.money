import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FilterProvider, useFilter } from "@/contexts/FilterContext";
import { useLocalTransactionFilters } from "@/hooks/transactions/useLocalTransactionFilters";
import { FILTER_LEDGER_KEY, PAGE_FILTERS_PREFIX } from "@/utils/filterStorage";
import { PhoneFilters } from "./PhoneFilters";
import { ActiveFilterChips } from "./ActiveFiltersDisplay";

vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "home" } }),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    accounts: [],
    categories: [{ name: "Groceries" }],
    vendors: [],
    transactions: [],
  }),
}));

/** The ledger's shared filters, with the page's own Reset. */
const Shared = ({ onReset }: { onReset?: () => void }) => {
  const filters = useFilter();
  return (
    <>
      <PhoneFilters
        filters={filters}
        onReset={() => {
          filters.setSelectedCategories([]);
          filters.setExcludeTransfers(false);
          filters.setDateRange(undefined);
          onReset?.();
        }}
      />
      {/* The chips the page shows from 640px; the count must match them. */}
      <ActiveFilterChips filters={filters} />
    </>
  );
};

const renderShared = (onReset?: () => void) =>
  render(
    <FilterProvider>
      <Shared onReset={onReset} />
    </FilterProvider>,
  );

const filtersButton = () => document.querySelector("[data-phone-filters]")!;
const countOnButton = () =>
  filtersButton().querySelector("[data-phone-filters-count]")?.textContent;

beforeEach(() => {
  localStorage.clear();
  // The ledger that saved the filters is the one that is open.
  localStorage.setItem(FILTER_LEDGER_KEY, "home");
});
afterEach(cleanup);

describe("PhoneFilters", () => {
  it("shows the filters saved with the ledger as soon as the page opens", () => {
    localStorage.setItem(
      "filter_selectedCategories",
      JSON.stringify(["groceries"]),
    );
    localStorage.setItem("filter_excludeTransfers", "true");
    localStorage.setItem(
      "filter_dateRange",
      JSON.stringify({ from: "2026-11-01", to: "2026-11-30" }),
    );
    renderShared();

    // Date, category and the switch: no click needed to find out.
    expect(countOnButton()).toBe("3");
    expect(filtersButton()).toHaveAccessibleName("Filters, 3 applied");
  });

  it("counts what the chips show, so the number and the chips agree", () => {
    localStorage.setItem(
      "filter_selectedCategories",
      JSON.stringify(["groceries"]),
    );
    localStorage.setItem("filter_minAmount", "20");
    localStorage.setItem("filter_searchTerm", JSON.stringify("coffee"));
    // Written as the search box does: the raw query is not a second filter.
    localStorage.setItem("filter_rawSearchQuery", JSON.stringify("coffee"));
    renderShared();

    const chips = document.querySelectorAll("[data-filter-chip]").length;
    // This month, category, amount and the search: four.
    expect(chips).toBe(4);
    expect(countOnButton()).toBe(String(chips));
  });

  it("has no badge, and a plain name, when nothing is applied", () => {
    // An empty date range is the default, not a filter.
    localStorage.setItem("filter_dateRange", JSON.stringify({}));
    renderShared();
    expect(countOnButton()).toBeUndefined();
    expect(filtersButton()).toHaveAccessibleName("Filters");
  });

  it("opens a sheet named Filters with the chips, the switch and Reset", async () => {
    localStorage.setItem(
      "filter_selectedCategories",
      JSON.stringify(["groceries"]),
    );
    renderShared();
    await userEvent.click(filtersButton());

    const sheet = await screen.findByRole("dialog", { name: "Filters" });
    expect(
      within(sheet).getByRole("button", {
        name: "Remove filter: Category: Groceries",
      }),
    ).toBeInTheDocument();
    expect(
      within(sheet).getByRole("switch", { name: "Exclude transfers" }),
    ).toBeInTheDocument();
    expect(
      within(sheet).getByRole("button", { name: "Reset filters" }),
    ).toBeInTheDocument();

    await userEvent.click(within(sheet).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("offers no Reset when there is nothing to reset", async () => {
    localStorage.setItem("filter_dateRange", JSON.stringify({}));
    renderShared();
    await userEvent.click(filtersButton());
    const sheet = await screen.findByRole("dialog", { name: "Filters" });
    expect(
      within(sheet).getByRole("button", { name: "Reset filters" }),
    ).toBeDisabled();
  });

  it("starts on the sheet, not on a chip, so a keypress removes nothing", async () => {
    localStorage.setItem(
      "filter_selectedCategories",
      JSON.stringify(["groceries"]),
    );
    renderShared();
    await userEvent.click(filtersButton());
    const sheet = await screen.findByRole("dialog", { name: "Filters" });
    expect(sheet).toHaveFocus();
  });

  it("switches Exclude transfers and updates the count", async () => {
    localStorage.setItem("filter_dateRange", JSON.stringify({}));
    renderShared();
    expect(countOnButton()).toBeUndefined();
    await userEvent.click(filtersButton());
    await userEvent.click(
      await screen.findByRole("switch", { name: "Exclude transfers" }),
    );
    expect(countOnButton()).toBe("1");
  });

  it("resets from the sheet", async () => {
    localStorage.setItem(
      "filter_selectedCategories",
      JSON.stringify(["groceries"]),
    );
    localStorage.setItem("filter_excludeTransfers", "true");
    const onReset = vi.fn();
    renderShared(onReset);
    await userEvent.click(filtersButton());
    await userEvent.click(
      await screen.findByRole("button", { name: "Reset filters" }),
    );
    expect(onReset).toHaveBeenCalledTimes(1);
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    expect(within(sheet).getByText("No filters applied")).toBeInTheDocument();
    expect(countOnButton()).toBeUndefined();
  });

  it("puts focus on Done when the last chip is removed in the sheet", async () => {
    localStorage.setItem(
      "filter_selectedCategories",
      JSON.stringify(["groceries"]),
    );
    localStorage.setItem("filter_dateRange", JSON.stringify({}));
    renderShared();
    await userEvent.click(filtersButton());
    const sheet = await screen.findByRole("dialog", { name: "Filters" });
    await userEvent.click(
      within(sheet).getByRole("button", {
        name: "Remove filter: Category: Groceries",
      }),
    );
    expect(within(sheet).getByRole("button", { name: "Done" })).toHaveFocus();
  });

  it("leaves out the switch where the page has none (Scheduled transactions)", async () => {
    const Scheduled = () => {
      const filters = useLocalTransactionFilters("scheduled");
      return (
        <PhoneFilters
          filters={filters}
          onReset={filters.handleResetFilters}
          showExcludeTransfers={false}
        />
      );
    };
    // The page's own set is read from storage on load, like the shared one.
    localStorage.setItem(
      `${PAGE_FILTERS_PREFIX}scheduled`,
      JSON.stringify({ selectedCategories: ["groceries"] }),
    );
    render(
      <FilterProvider>
        <Scheduled />
      </FilterProvider>,
    );
    expect(countOnButton()).toBe("1");
    await userEvent.click(filtersButton());
    const sheet = await screen.findByRole("dialog", { name: "Filters" });
    expect(within(sheet).queryByRole("switch")).toBeNull();
    await userEvent.click(
      within(sheet).getByRole("button", { name: "Reset filters" }),
    );
    expect(within(sheet).getByText("No filters applied")).toBeInTheDocument();
  });

  it("is a phone control: hidden from 640px, where the page shows the filters inline", () => {
    renderShared();
    expect(filtersButton().className).toContain("sm:hidden");
    expect(filtersButton().className).toContain("h-11");
  });
});
