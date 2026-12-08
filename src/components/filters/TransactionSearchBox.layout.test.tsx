import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FilterProvider, useFilter } from "@/contexts/FilterContext";
import { FILTER_LEDGER_KEY } from "@/utils/filterStorage";
import { TransactionSearchBox } from "./TransactionSearchBox";

vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "home" } }),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    accounts: [],
    categories: [{ name: "Groceries" }],
    subCategories: [],
    vendors: [],
    transactions: [],
  }),
}));

const Box = ({ withToolbar }: { withToolbar: boolean }) => {
  const filters = useFilter();
  return (
    <TransactionSearchBox
      filters={filters}
      onReset={() => {}}
      toolbar={
        withToolbar
          ? {
              leading: <button type="button">Switch</button>,
              end: <button type="button">Reset</button>,
            }
          : undefined
      }
      trailing={withToolbar ? undefined : <button type="button">Clear</button>}
    />
  );
};

const renderBox = (withToolbar: boolean) =>
  render(
    <FilterProvider>
      <Box withToolbar={withToolbar} />
    </FilterProvider>,
  );

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(FILTER_LEDGER_KEY, "home");
  localStorage.setItem(
    "filter_selectedCategories",
    JSON.stringify(["groceries"]),
  );
});
afterEach(cleanup);

describe("TransactionSearchBox desktop layout (F2)", () => {
  it("puts the applied filters in the toolbar row, between the switch and Reset", () => {
    renderBox(true);
    const toolbar = document.querySelector<HTMLElement>(
      "[data-filter-toolbar]",
    )!;
    const group = within(toolbar).getByRole("group", {
      name: "Applied filters",
    });
    // Saved filters show at once, with nothing hidden.
    expect(group.querySelectorAll("[data-filter-chip]").length).toBe(2);
    // Switch, chips, Reset: the order they read and tab in.
    const order = [
      within(toolbar).getByText("Switch"),
      group,
      within(toolbar).getByText("Reset"),
    ];
    expect(
      order.every(
        (node, i) =>
          i === 0 ||
          order[i - 1].compareDocumentPosition(node) &
            Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);
    // One chips group on the page, so no row of its own above the search box.
    expect(
      screen.getAllByRole("group", { name: "Applied filters" }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("combobox").compareDocumentPosition(group) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("puts the chips in the search row when the screen has no toolbar", () => {
    renderBox(false);
    expect(document.querySelector("[data-filter-toolbar]")).toBeNull();
    const group = screen.getByRole("group", { name: "Applied filters" });
    const searchRow = screen
      .getByRole("combobox")
      .closest(".flex.items-center")!;
    expect(searchRow.contains(group)).toBe(true);
  });

  it("returns focus to the search box when the last chip is removed", async () => {
    renderBox(true);
    // Remove every chip: the date range and the category.
    while (document.querySelector("[data-filter-chip]")) {
      await userEvent.click(
        document.querySelector<HTMLElement>("[data-filter-chip]")!,
      );
    }
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
  });
});
