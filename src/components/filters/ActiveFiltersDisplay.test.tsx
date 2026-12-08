import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActiveFilterChips, type ActiveFilters } from "./ActiveFiltersDisplay";
import { TransactionSearchBox } from "./TransactionSearchBox";

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    accounts: [{ name: "Joint Checking", type: "Checking" }],
    categories: [{ name: "Groceries" }],
    subCategories: [],
    vendors: [{ name: "Starbucks" }],
    transactions: [],
  }),
}));

afterEach(cleanup);

const filters = (over: Partial<ActiveFilters> = {}) => {
  const base = {
    dateRange: undefined,
    selectedAccounts: [] as string[],
    selectedCategories: [] as string[],
    selectedSubCategories: [] as string[],
    selectedVendors: [] as string[],
    searchTerm: "",
    excludeTransfers: false,
    minAmount: undefined,
    maxAmount: undefined,
    transactionType: undefined,
    limit: undefined,
    sortOrder: undefined,
    setDateRange: vi.fn(),
    setSelectedAccounts: vi.fn(),
    setSelectedCategories: vi.fn(),
    setSelectedSubCategories: vi.fn(),
    setSelectedVendors: vi.fn(),
    setSearchTerm: vi.fn(),
    setMinAmount: vi.fn(),
    setMaxAmount: vi.fn(),
    setTransactionType: vi.fn(),
    setLimit: vi.fn(),
    setSortOrder: vi.fn(),
    setExcludeTransfers: vi.fn(),
    setRawSearchQuery: vi.fn(),
  };
  return { ...base, ...over } as ActiveFilters & typeof base;
};

describe("applied filters row", () => {
  it("says so when nothing is applied, instead of disappearing", () => {
    render(<ActiveFilterChips filters={filters()} />);
    expect(screen.getByText("No filters applied")).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Applied filters" }),
    ).toBeInTheDocument();
  });

  it("shows each filter as a chip that removes it, and drops the message", async () => {
    const f = filters({
      selectedCategories: ["groceries"],
      minAmount: 20,
      transactionType: "expense",
    });
    render(<ActiveFilterChips filters={f} />);

    expect(screen.queryByText("No filters applied")).not.toBeInTheDocument();
    expect(screen.getByText("Category: Groceries")).toBeInTheDocument();
    expect(screen.getByText("Over 20")).toBeInTheDocument();
    expect(screen.getByText("Expenses")).toBeInTheDocument();

    await userEvent.click(screen.getByText("Category: Groceries"));
    expect(f.setSelectedCategories).toHaveBeenCalledWith([]);
  });

  it("makes each chip a keyboard-reachable button named for what it removes", async () => {
    const f = filters({ selectedCategories: ["groceries"] });
    render(<ActiveFilterChips filters={f} />);

    const chip = screen.getByRole("button", {
      name: "Remove filter: Category: Groceries",
    });
    await userEvent.tab();
    expect(chip).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(f.setSelectedCategories).toHaveBeenCalledWith([]);
  });

  it("shares the search row with the box, so it costs no row of its own", () => {
    render(<TransactionSearchBox filters={filters()} onReset={vi.fn()} />);
    const row = screen.getByRole("group", { name: "Applied filters" });
    const box = screen.getByRole("combobox");
    // DOCUMENT_POSITION_FOLLOWING: the row comes after the search box, in the
    // same flex row (from 640px; phones show the chips in the Filters sheet).
    expect(
      box.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(box.closest(".flex.items-center")?.contains(row)).toBe(true);
  });
});

/*
 * Removing a chip deletes the button that had focus. Focus must go on to a
 * neighbouring chip, or the search box, never fall to the top of the page.
 */
describe("focus after removing a chip", () => {
  const Harness = ({ initial }: { initial: string[] }) => {
    const [selected, setSelected] = React.useState(initial);
    return (
      <div>
        <ActiveFilterChips
          filters={filters({
            selectedCategories: selected,
            setSelectedCategories: setSelected,
          })}
        />
        <button type="button" role="combobox" aria-expanded="false">
          Search
        </button>
      </div>
    );
  };
  const chip = (name: string) =>
    screen.getByRole("button", { name: `Remove filter: ${name}` });

  it("with several chips, lands on the next one, or the last", async () => {
    const Two = () => {
      const [selected, setSelected] = React.useState(["a", "b", "c"]);
      return (
        <ActiveFilterChips
          filters={filters({
            selectedCategories: selected,
            setSelectedCategories: setSelected,
          })}
        />
      );
    };
    render(<Two />);
    const names = () =>
      screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"));
    expect(names()).toEqual([
      "Remove filter: Category: a",
      "Remove filter: Category: b",
      "Remove filter: Category: c",
    ]);
    // Remove the middle one: focus goes to the one that moved into its place.
    screen.getAllByRole("button")[1].focus();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Remove filter: Category: c" }),
    );
    // Remove the last: focus goes to the new last one.
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Remove filter: Category: a" }),
    );
  });

  it("with no chips left, lands on the search box", async () => {
    render(<Harness initial={["groceries"]} />);
    chip("Category: Groceries").focus();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
  });
});
