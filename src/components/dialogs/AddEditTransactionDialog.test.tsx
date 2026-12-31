import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { addDays, format } from "date-fns";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import AddEditTransactionDialog from "./AddEditTransactionDialog";

// The hooks hand back the same objects every time, as the providers do: new
// ones on each render would keep the dialog's effects running for ever.
const stubs = vi.hoisted(() => ({
  transactions: {
    accounts: [],
    vendors: [],
    categories: [],
    allSubCategories: [],
    subCategories: [],
    transactions: [],
    scheduledTransactions: [],
    accountCurrencyMap: new Map(),
    addTransaction: async () => ({ id: "new" }),
    updateTransaction: () => {},
    updateScheduledTransaction: () => {},
  },
  currency: {
    currencySymbols: { USD: "$" },
    formatCurrency: String,
    convertBetweenCurrencies: Number,
    selectedCurrency: "USD",
  },
  ledger: { activeLedger: { id: "l1", currency: "USD" } },
  data: { getAccountCurrency: async () => "USD" },
  ai: { config: {} },
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => stubs.transactions,
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => stubs.currency,
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => stubs.ledger,
}));
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => stubs.data,
}));
vi.mock("@/hooks/useAIConfig", () => ({
  useAIConfig: () => stubs.ai,
}));

const matchPhone = (matches: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));

const open = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <AddEditTransactionDialog isOpen onOpenChange={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  );

const copy = {
  date: "2026-01-05T12:00:00",
  account: "Checking",
  vendor: "Corner Bakery",
  category: "Food",
  amount: -20,
  singleSided: true,
};

describe("AddEditTransactionDialog", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("on a phone, keeps Cancel and Save in a top bar with no close cross", () => {
    matchPhone(true);
    open();
    expect(
      screen.getByRole("heading", { name: "Add expense" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute(
      "type",
      "submit",
    );
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("on a wide screen, keeps the window with its buttons at the end", () => {
    matchPhone(false);
    open();
    expect(
      screen.getByRole("button", { name: "Add transaction" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  const row = (name: RegExp) => screen.getByRole("button", { name });

  it.each([
    [/^Payee/, "Search...", "Corner Bakery"],
    [/^Category/, "Search categories...", "Pets:Vet"],
    [/^Account/, "Search accounts...", "Holiday Fund"],
  ])("says a new name is added on saving, under %s", (name, search, text) => {
    matchPhone(true);
    open();
    fireEvent.click(row(name));
    fireEvent.change(screen.getByPlaceholderText(search), {
      target: { value: text },
    });
    fireEvent.click(row(new RegExp(`^Create "${text}"`)));
    expect(row(name).parentElement).toHaveTextContent(
      "New, added when you save",
    );
  });

  it("lists hidden accounts last, under their own heading", () => {
    matchPhone(true);
    const original = stubs.transactions.accounts;
    stubs.transactions.accounts = [
      { id: "a2", name: "Business Card", is_account: true, hidden: true },
      { id: "a1", name: "Main", is_account: true, currency: "USD" },
      { id: "a3", name: "Old Card", is_account: true, hidden: true },
      { id: "a4", name: "Savings", is_account: true, currency: "USD" },
    ] as never;
    open();
    fireEvent.click(row(/^Account/));
    const heading = screen.getByRole("heading", { name: "Hidden accounts" });
    const follows = (name: string) =>
      heading.compareDocumentPosition(screen.getByRole("button", { name })) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    expect(follows("Business Card")).toBeTruthy();
    expect(follows("Old Card")).toBeTruthy();
    expect(follows("Main")).toBeFalsy();
    expect(follows("Savings")).toBeFalsy();
    stubs.transactions.accounts = original;
  });

  it("offers no closed account, except to an entry already on it", () => {
    matchPhone(true);
    const accounts = [
      { id: "a1", name: "Main", is_account: true, currency: "USD" },
      {
        id: "a2",
        name: "Old",
        is_account: true,
        currency: "USD",
        closed: true,
      },
    ];
    stubs.transactions.accounts = accounts as never[];
    const { unmount } = open();
    fireEvent.click(row(/^Account/));
    expect(screen.getByRole("button", { name: /^Main/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Old/ })).toBeNull();
    unmount();

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <AddEditTransactionDialog
            isOpen
            onOpenChange={vi.fn()}
            transactionToEdit={{ ...copy, account: "Old" }}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.click(row(/^Account/));
    expect(screen.getByRole("button", { name: /^Old/ })).toBeInTheDocument();
    stubs.transactions.accounts = [];
  });

  it("shows each missing field's message under that field", async () => {
    matchPhone(true);
    open();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Account is required")).toBeInTheDocument();
    expect(row(/^Account/).parentElement).toHaveTextContent(
      "Account is required",
    );
  });

  it.each([true, false])(
    "saves a copy as a new transaction, with one-tap dates",
    async (phone) => {
      matchPhone(phone);
      const add = vi.spyOn(stubs.transactions, "addTransaction");
      const update = vi.spyOn(stubs.transactions, "updateTransaction");
      render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <AddEditTransactionDialog
              isOpen
              onOpenChange={vi.fn()}
              transactionToEdit={copy}
            />
          </MemoryRouter>
        </QueryClientProvider>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Tomorrow" }));
      fireEvent.click(
        screen.getByRole("button", {
          name: phone ? "Save" : /add transaction/i,
        }),
      );
      const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");
      await waitFor(() =>
        expect(add).toHaveBeenCalledWith(
          expect.objectContaining({ date: tomorrow, amount: -20 }),
        ),
      );
      expect(update).not.toHaveBeenCalled();
      add.mockRestore();
      update.mockRestore();
    },
  );

  it.each([true, false])("takes notes over several lines", (phone) => {
    matchPhone(phone);
    open();
    expect(screen.getByLabelText(/^(Notes|Remarks)$/).tagName).toBe("TEXTAREA");
  });
});
