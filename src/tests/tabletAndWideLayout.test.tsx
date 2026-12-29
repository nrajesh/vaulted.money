import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import TransactionTable from "@/components/transactions/TransactionTable";
import HomeDemoCards from "@/components/homepage/HomeDemoCards";
import { Transaction } from "@/types/dataProvider";

// Space audit, batch 6: the layout rules are plain classes, so these tests
// pin them (the real gaps are measured in a browser by
// scripts/check-tablet-wide.mjs).

vi.mock("@/components/attachments/useDropAttachment", () => ({
  useDropAttachment: () => ({ dropFile: () => {}, confirmDialog: null }),
}));
vi.mock("@/hooks/useAttachments", () => ({
  useAttachmentIds: () => new Set<string>(),
}));
vi.mock("@/components/attachments/AttachmentViewerDialog", () => ({
  AttachmentViewerDialog: () => null,
}));
vi.mock("@/utils/haptics", () => ({
  lightHaptic: vi.fn(() => Promise.resolve()),
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    selectedCurrency: "USD",
    formatCurrency: String,
    convertBetweenCurrencies: (n: number) => n,
  }),
}));
vi.mock("@/components/ui/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));
vi.mock("@/hooks/useTableSort", () => ({
  useTableSort: ({ data }: { data: unknown[] }) => ({
    sortedData: data,
    sortConfig: { key: "date", direction: "desc" },
    handleHeaderClick: vi.fn(),
    handleHeaderRightClick: vi.fn(),
  }),
}));

const groceries: Transaction = {
  id: "t1",
  date: "2023-10-20T12:00:00.000Z",
  amount: -42.5,
  account: "Everyday Account",
  vendor: "Corner Grocer",
  category: "Food",
  sub_category: "Groceries",
  remarks: "Weekly shop",
  currency: "USD",
  user_id: "user1",
  created_at: "2023-01-01T00:00:00.000Z",
};

describe("Transactions card list (F12, F14)", () => {
  const renderCards = () =>
    render(
      <MemoryRouter>
        <TransactionTable
          transactions={[groceries]}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          onRowDoubleClick={vi.fn()}
          onScheduleTransactions={vi.fn()}
          view="cards"
        />
      </MemoryRouter>,
    );

  it("goes to two columns from 576px of list width, never by viewport", () => {
    renderCards();
    const list = screen.getByTestId("transaction-card-list");
    expect(list).toHaveClass("@container");
    expect(list.firstElementChild).toHaveClass("grid", "@xl:grid-cols-2");
    // A grid item must be allowed to shrink or a long name overflows.
    expect(list.firstElementChild).toHaveClass("[&>*]:min-w-0");
  });

  it("puts the menu on the amount's line and the tags beside the payee column", () => {
    renderCards();
    const card = screen
      .getAllByText("Corner Grocer")
      .map((el) => el.closest("[data-swipe-card]"))
      .find(Boolean) as HTMLElement;
    const menu = card.querySelector('button[aria-label^="More actions"]')!;
    const amount = card.querySelector(".tabular-nums")!;
    // Same row: the amount and the menu share one parent.
    expect(menu.closest("div.flex.min-w-0.items-start.gap-2")).toBe(
      amount.parentElement,
    );
    // The tags sit in the card's content column, not in a column left of the
    // amount.
    const tag = screen
      .getAllByText("Food:Groceries")
      .find((el) => card.contains(el)) as HTMLElement;
    expect(amount.parentElement!.contains(tag)).toBe(false);
  });
});

describe("Homepage video grid (F27)", () => {
  it("ends with a way into the demo", () => {
    render(
      <MemoryRouter>
        <HomeDemoCards />
      </MemoryRouter>,
    );
    const items = screen.getAllByRole("listitem");
    // Eleven videos, newest first, then the tile.
    expect(items).toHaveLength(12);
    expect(items[0]).toHaveTextContent("Note it now, sort it later");
    const link = screen.getByRole("link", { name: /demo data/i });
    expect(link).toHaveAttribute("href", "/ledgers?demo=1");
  });
});
