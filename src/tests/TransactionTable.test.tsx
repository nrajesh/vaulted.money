import { render, screen, within, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import TransactionTable from "@/components/transactions/TransactionTable";
import { BrowserRouter } from "react-router-dom";
import { Transaction } from "@/types/dataProvider";
import { duplicateTransactionPayload } from "@/utils/duplicateTransaction";
import { firePointer, swipe } from "@/tests/pointerEvents";
import { addDays, format } from "date-fns";

const attachments = vi.hoisted(() => ({ ids: new Set<string>() }));
vi.mock("@/components/attachments/useDropAttachment", () => ({
  useDropAttachment: () => ({ dropFile: () => {}, confirmDialog: null }),
}));
vi.mock("@/hooks/useAttachments", () => ({
  useAttachmentIds: () => attachments.ids,
}));
vi.mock("@/components/attachments/AttachmentViewerDialog", () => ({
  AttachmentViewerDialog: ({
    transactionId,
  }: {
    transactionId: string | null;
  }) =>
    transactionId ? <div data-testid="viewer">{transactionId}</div> : null,
}));
vi.mock("@/utils/haptics", () => ({
  lightHaptic: vi.fn(() => Promise.resolve()),
}));

// Mocks
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    selectedCurrency: "USD",
    formatCurrency: (n: number, code = "USD") => `${code} ${n.toFixed(2)}`,
    // One euro is two dollars.
    convertBetweenCurrencies: (n: number, from: string) =>
      from === "EUR" ? n * 2 : n,
  }),
}));

vi.mock("@/components/ui/use-toast", () => ({
  useToast: () => ({
    toast: vi.fn(),
  }),
}));

vi.mock("@/hooks/useTableSort", () => ({
  useTableSort: ({ data }: { data: unknown[] }) => ({
    sortedData: data,
    sortConfig: { key: "date", direction: "desc" },
    handleHeaderClick: vi.fn(),
    handleHeaderRightClick: vi.fn(),
  }),
}));

describe("TransactionTable", () => {
  const mockTransactions: Transaction[] = [
    {
      id: "1",
      date: "2023-10-27T00:00:00.000Z",
      amount: 100,
      account: "Test Account",
      vendor: "Test Vendor",
      category: "Utilities",
      sub_category: "Electric",
      remarks: "Test Transaction",
      currency: "USD",
      user_id: "user1",
      created_at: "2023-01-01T00:00:00.000Z",
      is_scheduled_origin: true,
      recurrence_id: "rec1",
    },
    {
      id: "2",
      date: "2023-10-27T00:00:00.000Z",
      amount: 50,
      account: "Bank A",
      vendor: "Bank B",
      category: "Transfer",
      transfer_id: "transfer123",
      currency: "USD",
      user_id: "user1",
      created_at: "2023-01-01T00:00:00.000Z",
    },
  ];

  it("keeps every card and row the same height", () => {
    const { container } = render(
      <BrowserRouter>
        <TransactionTable
          transactions={mockTransactions}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
        />
      </BrowserRouter>,
    );
    const cards = container.querySelectorAll(".app-mobile-row");
    expect(cards).toHaveLength(2);
    cards.forEach((card) => {
      // One line each, with a line kept for notes even when there are none.
      expect(card.querySelector("[data-row-payee]")).toHaveClass("truncate");
      expect(card.querySelector("[data-row-notes]")).toHaveClass("truncate");
    });
    container
      .querySelectorAll("[data-cell-text]")
      .forEach((text) => expect(text).toHaveClass("truncate"));
    expect(
      container.querySelectorAll("[data-cell-text]").length,
    ).toBeGreaterThan(0);
  });

  it("shows the clip only on rows with a bill, and it opens the viewer", async () => {
    attachments.ids = new Set(["2"]);
    const onRowDoubleClick = vi.fn();
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={mockTransactions}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          onRowDoubleClick={onRowDoubleClick}
        />
      </BrowserRouter>,
    );
    // Phone card and table row both render in jsdom.
    const clips = screen.getAllByRole("button", {
      name: "View attached bill: Bank B",
    });
    expect(clips.length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("button", { name: "View attached bill: Test Vendor" }),
    ).toBeNull();
    await userEvent.click(clips[0]);
    expect(screen.getByTestId("viewer")).toHaveTextContent("2");
    expect(onRowDoubleClick).not.toHaveBeenCalled();
    attachments.ids = new Set();
  });

  it("shows a balance column only when switched on, and remembers it", async () => {
    localStorage.removeItem("transactions_show_balance");
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={mockTransactions}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          balances={new Map([["1", 1234.5]])}
        />
      </BrowserRouter>,
    );
    expect(
      screen.queryByRole("columnheader", { name: "Balance" }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show balance" }));
    expect(
      screen.getByRole("columnheader", { name: "Balance" }),
    ).toBeInTheDocument();
    // The table cell and the phone card (CSS shows one of them).
    expect(screen.getAllByText("$1,234.50")).toHaveLength(2);
    expect(localStorage.getItem("transactions_show_balance")).toBe("1");
    localStorage.removeItem("transactions_show_balance");
  });

  it("renders 'Go to scheduled transaction' button with aria-label", () => {
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={mockTransactions}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
        />
      </BrowserRouter>,
    );

    const scheduleButtons = screen.getAllByLabelText(
      "Go to scheduled transaction",
    );
    expect(scheduleButtons.length).toBeGreaterThan(0);
    expect(scheduleButtons[0].tagName).toBe("BUTTON");
  });

  it("renders 'Unlink transfer' button with aria-label", () => {
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={mockTransactions}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          onUnlinkTransaction={vi.fn()}
        />
      </BrowserRouter>,
    );

    const unlinkButtons = screen.getAllByLabelText(/^Unlink transfer: /);
    expect(unlinkButtons.length).toBeGreaterThan(0);
    expect(unlinkButtons[0].tagName).toBe("BUTTON");
  });
  it("opens a row with one click or Enter, but not from its checkbox", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={[mockTransactions[0]]}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          onRowDoubleClick={onOpen}
          view="responsive"
        />
      </BrowserRouter>,
    );
    const row = screen
      .getAllByRole("row")
      .find((r) => within(r).queryByText("Test Vendor"))!;

    // The row is a tab stop; Enter on it opens the transaction.
    row.focus();
    expect(row).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenCalledTimes(1);

    // One click opens it too.
    await user.click(within(row).getByText("Test Vendor"));
    expect(onOpen).toHaveBeenCalledTimes(2);

    // The checkbox only selects.
    await user.click(within(row).getByRole("checkbox"));
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it("clicking a projected row, or pressing Enter on it, opens its schedule", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    window.history.pushState({}, "", "/transactions");
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={[
            {
              ...mockTransactions[0],
              id: "proj_1",
              is_projected: true,
              recurrence_id: "rec9",
            },
          ]}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          onRowDoubleClick={onOpen}
          view="responsive"
        />
      </BrowserRouter>,
    );
    const row = screen
      .getAllByRole("row")
      .find((r) => within(r).queryByText("Test Vendor"))!;

    await user.click(within(row).getByText("Test Vendor"));
    expect(window.location.search).toBe("?id=rec9");
    expect(window.location.pathname).toBe("/scheduled");

    window.history.pushState({}, "", "/transactions");
    row.focus();
    await user.keyboard("{Enter}");
    expect(window.location.pathname).toBe("/scheduled");
    // A projected row is not a real transaction, so it never opens the editor.
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("hides the empty selection bar at every size until something is selected", () => {
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={mockTransactions}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
        />
      </BrowserRouter>,
    );
    const bar = screen.getByText(/0 selected/).closest(".app-table-toolbar");
    expect(bar).toHaveClass("hidden");
    // No breakpoint brings the empty bar back (it showed on desktop).
    expect(bar?.className).not.toMatch(/\b(sm|md|lg|xl):block\b/);
  });

  it("opens on the page that holds today's rows when scheduled rows from the future fill page 1", () => {
    const day = (offset: number) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + offset);
      return d.toISOString();
    };
    const row = (name: string, offset: number): Transaction => ({
      ...mockTransactions[0],
      id: name,
      vendor: name,
      date: day(offset),
      is_scheduled_origin: false,
      recurrence_id: undefined,
    });
    // Newest first, as the table sorts: 12 rows ahead, then today and earlier.
    const rows = [
      ...Array.from({ length: 12 }, (_, i) => row(`Ahead ${i}`, 30 - i)),
      row("Added today", 0),
      row("Yesterday", -1),
    ];
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={rows}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
        />
      </BrowserRouter>,
    );
    expect(screen.getAllByText("Added today").length).toBeGreaterThan(0);
    expect(screen.queryByText("Ahead 0")).toBeNull();
  });
});

/*
 * Phone transaction cards: swipe left reveals Delete, swipe right reveals
 * Duplicate, long press and the "…" button open the same menu the card's
 * right-click menu offered before. The desktop table rows are unchanged.
 */
describe("TransactionTable phone card gestures", () => {
  const groceries: Transaction = {
    id: "t-groceries",
    date: "2023-10-20T12:00:00.000Z",
    amount: -42.5,
    account: "Everyday Account",
    vendor: "Corner Grocer",
    category: "Food",
    remarks: "Weekly shop",
    currency: "USD",
    user_id: "user1",
    created_at: "2023-01-01T00:00:00.000Z",
  };
  const projected: Transaction = {
    id: "proj_rent",
    date: "2099-01-01T12:00:00.000Z",
    amount: -900,
    account: "Everyday Account",
    vendor: "Hillside Lettings",
    category: "Housing",
    currency: "USD",
    user_id: "user1",
    created_at: "2023-01-01T00:00:00.000Z",
    is_projected: true,
    recurrence_id: "rec-rent",
  };

  const renderTable = (
    props: Partial<React.ComponentProps<typeof TransactionTable>> = {},
  ) => {
    const handlers = {
      onDeleteTransactions: vi.fn(),
      onAddTransaction: vi.fn(),
      onRowDoubleClick: vi.fn(),
      onScheduleTransactions: vi.fn(),
    };
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={[groceries, projected]}
          loading={false}
          onRefresh={vi.fn()}
          view="cards"
          {...handlers}
          {...props}
        />
      </BrowserRouter>,
    );
    return handlers;
  };

  /** The payee name inside the phone card (the desktop row repeats it). */
  const payeeIn = (name: string) =>
    screen
      .getAllByText(name)
      .find((element) => element.closest("[data-swipe-card]")) as HTMLElement;
  const card = (name: string) =>
    payeeIn(name).closest("[data-swipe-card]") as HTMLElement;
  const swipeLayer = (name: string) =>
    card(name).querySelector("[data-swipe-content]") as HTMLElement;
  const swipeLeft = (name: string) =>
    swipe(payeeIn(name), { x: 250, y: 100 }, { x: 120, y: 104 });
  const swipeRight = (name: string) =>
    swipe(payeeIn(name), { x: 100, y: 100 }, { x: 230, y: 100 });

  it("swiping a phone card left reveals Delete and tapping it calls onDeleteTransactions with that id", async () => {
    const user = userEvent.setup();
    const { onDeleteTransactions } = renderTable();

    expect(
      within(card("Corner Grocer")).queryByRole("button", {
        name: "Delete Corner Grocer",
      }),
    ).toBeNull();
    swipeLeft("Corner Grocer");
    // Revealing alone deletes nothing.
    expect(onDeleteTransactions).not.toHaveBeenCalled();

    await user.click(
      within(card("Corner Grocer")).getByRole("button", {
        name: "Delete Corner Grocer",
      }),
    );
    expect(onDeleteTransactions).toHaveBeenCalledWith([{ id: "t-groceries" }]);
  });

  it("swiping right reveals Duplicate and tapping it calls onAddTransaction with duplicateTransactionPayload(transaction)", async () => {
    const user = userEvent.setup();
    const { onAddTransaction, onRowDoubleClick } = renderTable();

    swipeRight("Corner Grocer");
    expect(onAddTransaction).not.toHaveBeenCalled();
    await user.click(
      within(card("Corner Grocer")).getByRole("button", {
        name: "Duplicate Corner Grocer",
      }),
    );
    expect(onAddTransaction).toHaveBeenCalledWith(
      duplicateTransactionPayload(groceries),
    );
    // The tap on the revealed button does not also open the card.
    expect(onRowDoubleClick).not.toHaveBeenCalled();
  });

  it('the "…" menu lists the same actions as before (select, edit, schedule, duplicate, delete)', async () => {
    const user = userEvent.setup();
    const { onRowDoubleClick, onScheduleTransactions } = renderTable();

    await user.click(
      screen.getByRole("button", { name: "More actions for Corner Grocer" }),
    );
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Select",
      "Edit",
      "Schedule",
      "Duplicate",
      "Delete",
    ]);
    // Opening the menu never opens the card underneath.
    expect(onRowDoubleClick).not.toHaveBeenCalled();

    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(onRowDoubleClick).toHaveBeenCalledTimes(1);
    expect(onRowDoubleClick.mock.calls[0][0]).toBe(groceries);

    await user.click(
      screen.getByRole("button", { name: "More actions for Corner Grocer" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: "Schedule" }));
    expect(onScheduleTransactions).toHaveBeenCalledWith(
      [groceries],
      expect.any(Function),
    );
  });

  it("projected transactions have no Edit action (they can only skip that date)", async () => {
    const user = userEvent.setup();
    const { onDeleteTransactions } = renderTable();

    await user.click(
      screen.getByRole("button", {
        name: "More actions for Hillside Lettings",
      }),
    );
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Select",
      "Edit schedule",
      "Duplicate",
      "Skip this date",
    ]);
    await user.click(screen.getByRole("menuitem", { name: "Skip this date" }));
    expect(onDeleteTransactions).toHaveBeenCalledWith([{ id: "proj_rent" }]);
  });

  it("long press opens the menu", async () => {
    vi.useFakeTimers();
    renderTable();
    firePointer(payeeIn("Corner Grocer"), "pointerDown", { x: 200, y: 100 });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    firePointer(payeeIn("Corner Grocer"), "pointerUp", { x: 200, y: 100 });
    vi.useRealTimers();

    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toContain("Duplicate");
  });

  it("a tap on the card edits it, and a projected card opens its schedule instead", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", "/transactions");
    const { onRowDoubleClick } = renderTable();

    await user.click(payeeIn("Hillside Lettings"));
    expect(onRowDoubleClick).not.toHaveBeenCalled();
    expect(window.location.pathname + window.location.search).toBe(
      "/scheduled?id=rec-rent",
    );

    await user.click(payeeIn("Corner Grocer"));
    expect(onRowDoubleClick).toHaveBeenCalledTimes(1);
    expect(onRowDoubleClick.mock.calls[0][0]).toBe(groceries);
  });

  it("a tap on the card opens the details panel when onCardClick is given", async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();
    const { onRowDoubleClick } = renderTable({ onCardClick });

    await user.click(payeeIn("Corner Grocer"));
    expect(onCardClick).toHaveBeenCalledWith(groceries);
    expect(onRowDoubleClick).not.toHaveBeenCalled();
  });

  it("checkboxes and bulk select still work, and a card does not swipe while something is selected", async () => {
    const user = userEvent.setup();
    const { onDeleteTransactions, onRowDoubleClick } = renderTable();

    await user.click(
      within(card("Corner Grocer")).getByRole("checkbox", {
        name: "Select transaction: Corner Grocer",
      }),
    );
    expect(onRowDoubleClick).not.toHaveBeenCalled();
    expect(screen.getByText("1 selected")).toBeInTheDocument();

    swipeLeft("Hillside Lettings");
    expect(swipeLayer("Hillside Lettings").style.transform).toBe(
      "translateX(0px)",
    );

    await user.click(screen.getByRole("button", { name: /^Delete selected/ }));
    expect(onDeleteTransactions).toHaveBeenCalledWith([
      { id: "t-groceries", transfer_id: undefined },
    ]);
  });

  it("the card keeps its rounded shape while it slides", () => {
    renderTable();
    expect(card("Corner Grocer").className).toMatch(/\brounded-xl\b/);
  });
});

describe("TransactionTable dates", () => {
  it("shows dates in the app's date style, not the browser's short date", async () => {
    const { default: i18n } = await import("i18next");
    const { formatDisplayDate } = await import("@/utils/dateFormat");
    const date = "2023-10-27T12:00:00.000Z";
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={[
            {
              id: "d1",
              date,
              amount: 10,
              account: "Test Account",
              vendor: "Test Vendor",
              category: "Utilities",
              currency: "USD",
              user_id: "user1",
              created_at: "2023-01-01T00:00:00.000Z",
            },
          ]}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
        />
      </BrowserRouter>,
    );
    const expected = formatDisplayDate(date, i18n.language);
    expect(
      screen.getAllByText(expected, { exact: false }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText(new Date(date).toLocaleDateString(), { exact: false }),
    ).not.toBeInTheDocument();
  });
});

describe("copy to today and move to a day", () => {
  const row = (id: string, over: Partial<Transaction> = {}): Transaction => ({
    id,
    date: "2023-10-20T12:00:00",
    amount: -10,
    account: "Everyday Account",
    vendor: id,
    category: "Food",
    currency: "USD",
    user_id: "user1",
    created_at: "2023-01-01T00:00:00.000Z",
    ...over,
  });
  const show = (transactions: Transaction[]) => {
    const onMove = vi.fn();
    const onCopyToToday = vi.fn();
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={transactions}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          onMove={onMove}
          onCopyToToday={onCopyToToday}
          view="cards"
        />
      </BrowserRouter>,
    );
    return { onMove, onCopyToToday };
  };
  const day = (offset: number) =>
    format(addDays(new Date(), offset), "yyyy-MM-dd");
  const more = (name: string) =>
    screen.getByRole("button", { name: `More actions for ${name}` });
  const tick = (name: string) =>
    screen.getAllByRole("checkbox", { name: `Select transaction: ${name}` })[0];

  it("moves only the row whose menu was used", async () => {
    const user = userEvent.setup();
    const { onMove } = show([row("Bakery"), row("Cinema")]);
    await user.click(more("Bakery"));
    await user.click(screen.getByRole("menuitem", { name: "Change date" }));
    await user.click(
      screen.getByRole("menuitem", { name: "Move to yesterday" }),
    );
    expect(onMove).toHaveBeenCalledWith(
      [expect.objectContaining({ id: "Bakery" })],
      day(-1),
    );
  });

  it("moves every ticked row from a ticked row's menu", async () => {
    const user = userEvent.setup();
    const { onMove } = show([row("Bakery"), row("Cinema"), row("Diner")]);
    await user.click(tick("Bakery"));
    await user.click(tick("Cinema"));
    await user.click(more("Cinema"));
    await user.click(screen.getByRole("menuitem", { name: "Change date" }));
    await user.click(
      screen.getByRole("menuitem", { name: "Move to tomorrow" }),
    );
    expect(onMove.mock.calls[0][0].map((t: Transaction) => t.id)).toEqual([
      "Bakery",
      "Cinema",
    ]);
    expect(onMove.mock.calls[0][1]).toBe(day(1));
  });

  it("takes a transfer once, and copies it to today", async () => {
    const user = userEvent.setup();
    const { onCopyToToday } = show([
      row("Out", { transfer_id: "t1", account: "A" }),
      row("In", { transfer_id: "t1", account: "B", amount: 10 }),
    ]);
    await user.click(tick("Out"));
    await user.click(more("Out"));
    await user.click(screen.getByRole("menuitem", { name: "Change date" }));
    await user.click(screen.getByRole("menuitem", { name: "Copy to today" }));
    expect(onCopyToToday.mock.calls[0][0]).toHaveLength(1);
  });
});

describe("a future repeat's menu", () => {
  it("can happen today, but not be copied or moved", async () => {
    const user = userEvent.setup();
    const onMakeHappen = vi.fn();
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={[
            {
              id: "proj_rent",
              date: "2099-01-01T12:00:00",
              amount: -900,
              account: "Everyday Account",
              vendor: "Rent",
              category: "Housing",
              currency: "USD",
              user_id: "user1",
              created_at: "2023-01-01T00:00:00.000Z",
              is_projected: true,
              recurrence_id: "r1",
            },
          ]}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          onMove={vi.fn()}
          onCopyToToday={vi.fn()}
          onMakeHappen={onMakeHappen}
          view="cards"
        />
      </BrowserRouter>,
    );
    await user.click(
      screen.getByRole("button", { name: "More actions for Rent" }),
    );
    expect(screen.queryByRole("menuitem", { name: /^Move to/ })).toBeNull();
    await user.click(
      screen.getByRole("menuitem", { name: "Make happen today" }),
    );
    expect(onMakeHappen.mock.calls[0][0]).toHaveLength(1);
  });
});

describe("show only this", () => {
  it("filters by the payee, category or account of the row", async () => {
    const user = userEvent.setup();
    const onShowOnly = vi.fn();
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={[
            {
              id: "t1",
              date: "2023-10-20T12:00:00",
              amount: -5,
              account: "Wallet",
              vendor: "Bakery",
              category: "Food",
              currency: "USD",
              user_id: "user1",
              created_at: "2023-01-01T00:00:00.000Z",
            },
          ]}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          onShowOnly={onShowOnly}
          view="cards"
        />
      </BrowserRouter>,
    );
    for (const [name, field, value] of [
      ["Show only this payee", "vendor", "Bakery"],
      ["Show only this category", "category", "Food"],
      ["Show only this account", "account", "Wallet"],
    ]) {
      await user.click(
        screen.getByRole("button", { name: "More actions for Bakery" }),
      );
      await user.click(screen.getByRole("menuitem", { name: "Show only" }));
      await user.click(screen.getByRole("menuitem", { name }));
      expect(onShowOnly).toHaveBeenLastCalledWith(field, value);
    }
  });
});

describe("days and warnings", () => {
  const row = (id: string, day: string, over: Partial<Transaction> = {}) =>
    ({
      id,
      date: `${day}T12:00:00`,
      amount: -10,
      account: "Joint",
      vendor: `Payee ${id}`,
      category: "Food",
      currency: "USD",
      user_id: "l1",
      created_at: "",
      ...over,
    }) as Transaction;
  const show = (
    transactions: Transaction[],
    props: Partial<React.ComponentProps<typeof TransactionTable>> = {},
  ) =>
    render(
      <BrowserRouter>
        <TransactionTable
          transactions={transactions}
          loading={false}
          onRefresh={vi.fn()}
          onDeleteTransactions={vi.fn()}
          onAddTransaction={vi.fn()}
          view="cards"
          {...props}
        />
      </BrowserRouter>,
    );
  const headings = () =>
    screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);

  it("puts a day above its transactions with what it came to, without transfers", () => {
    show([
      row("1", "2025-03-04"),
      row("2", "2025-03-04", { amount: 25 }),
      row("3", "2025-03-03", { amount: -500, category: "Transfer" }),
    ]);
    const cards = headings().slice(0, 2);
    expect(cards[0]).toMatch(/Tue.*4.*2025.*Total \$15\.00/);
    // Nothing but a transfer: a day, and no total.
    expect(cards[1]).toMatch(/Mon.*3.*2025$/);
  });

  it("adds a day in two currencies up in the display currency", () => {
    show([
      row("1", "2025-03-04"),
      row("2", "2025-03-04", { currency: "EUR", amount: -5 }),
      row("3", "2025-03-03", { currency: "EUR", amount: -5 }),
    ]);
    expect(headings()[0]).toContain("Total -$20.00");
    expect(headings()[1]).toContain("Total -€5.00");
  });

  it("says which account a payment empties, and how soon the next one is", () => {
    const { container } = show(
      [row("1", "2025-03-05"), row("2", "2025-03-04")],
      {
        outlooks: new Map([
          ["1", { days: 5, level: "red", balance: -40, limit: 0 }],
          ["2", { days: 1, level: "amber", balance: 5, limit: 0 }],
        ]),
      },
    );
    const notes = container.querySelectorAll(
      ".app-mobile-row [data-payment-note]",
    );
    expect(notes[0]).toHaveTextContent("In 5 days · Takes Joint to USD -40.00");
    expect(notes[1]).toHaveTextContent(/^Tomorrow$/);
    expect(
      container.querySelector(".app-mobile-row.app-warn-red"),
    ).toBeTruthy();
    expect(
      container.querySelector(".app-mobile-row.app-warn-amber"),
    ).toBeTruthy();
  });

  describe("a day split over two pages", () => {
    const previous = "More from this day on the previous page";
    const next = "More from this day on the next page";
    // The table is in the page as well, hidden by CSS alone.
    const button = (name: string) =>
      within(screen.getByTestId("transaction-card-list")).queryByRole(
        "button",
        { name },
      );
    const payees = (container: HTMLElement) =>
      Array.from(
        container.querySelectorAll(".app-mobile-row [data-row-payee]"),
        (payee) => payee.textContent,
      );
    /** Ten rows make a page: 4 March has its last two, and one on the next. */
    const split = () => [
      ...Array.from({ length: 8 }, (_, i) => row(`new${i}`, "2025-03-05")),
      row("a", "2025-03-04"),
      row("b", "2025-03-04"),
      row("c", "2025-03-04"),
      row("old", "2025-03-03"),
    ];

    it("leads to the rest of the day and back", async () => {
      const scrolled = vi.fn();
      Element.prototype.scrollIntoView = scrolled;
      const { container } = show(split());
      expect(button(previous)).toBeNull();
      await userEvent.click(button(next)!);

      expect(payees(container)).toEqual(["Payee c", "Payee old"]);
      expect(button(next)).toBeNull();
      const day = () =>
        screen
          .getAllByRole("heading", { level: 2 })
          .find((heading) => /Mar 4|4.*Mar/.test(heading.textContent!));
      expect(scrolled.mock.contexts[0]).toBe(day());
      expect(day()).toHaveFocus();

      await userEvent.click(button(previous)!);
      expect(payees(container)).toHaveLength(10);
      expect(payees(container).slice(-2)).toEqual(["Payee a", "Payee b"]);
      // The day, not the top of the page: it may be at the very end.
      expect(scrolled.mock.contexts[1]).toBe(day());
      expect(day()).toHaveFocus();
    });

    it("says nothing when a day ends with its page", () => {
      show(split().filter(({ id }) => id !== "c"));
      expect(button(previous)).toBeNull();
      expect(button(next)).toBeNull();
    });

    it("says both on a page in the middle of a long day", async () => {
      show(Array.from({ length: 25 }, (_, i) => row(`long${i}`, "2025-03-04")));
      await userEvent.click(button(next)!);
      expect(button(previous)).toBeInTheDocument();
      expect(button(next)).toBeInTheDocument();
    });
  });
});
