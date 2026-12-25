import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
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
    addTransaction: () => {},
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

  it("shows each missing field's message under that field", async () => {
    matchPhone(true);
    open();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Account is required")).toBeInTheDocument();
    expect(row(/^Account/).parentElement).toHaveTextContent(
      "Account is required",
    );
  });

  it.each([true, false])("takes notes over several lines", (phone) => {
    matchPhone(phone);
    open();
    expect(screen.getByLabelText(/^(Notes|Remarks)$/).tagName).toBe("TEXTAREA");
  });
});
