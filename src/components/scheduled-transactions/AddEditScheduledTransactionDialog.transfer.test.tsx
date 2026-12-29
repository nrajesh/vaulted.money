import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { addDays, format, subDays } from "date-fns";
// Fetched here, or a slow machine spends the first test's wait loading it.
import "@/components/dialogs/AddEditTransactionDialog";
import { AddEditScheduledTransactionDialog } from "./AddEditScheduledTransactionDialog";
import type { ScheduledTransaction } from "@/types/dataProvider";

/* Add scheduled is the Add transaction window with a schedule's extra rows. */

// The hooks hand back the same objects every time, as the providers do: new
// ones on each render would keep the dialog's effects running for ever.
const stubs = vi.hoisted(() => {
  const account = (name: string, currency: string) => ({ name, currency });
  return {
    transactions: {
      accounts: [
        account("Checking", "EUR"),
        account("Broker", "EUR"),
        account("Dollars", "USD"),
      ],
      vendors: [{ name: "Landlord" }],
      categories: [{ id: "c1", name: "Investments" }],
      subCategories: [],
      transactions: [],
      scheduledTransactions: [],
      accountCurrencyMap: new Map([
        ["Checking", "EUR"],
        ["Broker", "EUR"],
        ["Dollars", "USD"],
      ]),
    },
    currency: {
      currencySymbols: { EUR: "€", USD: "$" },
      formatCurrency: String,
      convertBetweenCurrencies: (value: number) => value * 2,
      selectedCurrency: "EUR",
    },
    ledger: { activeLedger: { id: "home", currency: "EUR" } },
    data: { getAccountCurrency: async () => "EUR" },
    ai: { config: {} },
  };
});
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
vi.mock("@/hooks/useAIConfig", () => ({ useAIConfig: () => stubs.ai }));

const schedule = (over: Partial<ScheduledTransaction> = {}) =>
  ({
    id: "s1",
    user_id: "home",
    account: "Checking",
    vendor: "Broker",
    category: "Investments",
    amount: -2000,
    currency: "EUR",
    date: "2030-01-15T12:00:00",
    frequency: "3m",
    end_date: null,
    created_at: "2026-01-01T00:00:00.000Z",
    ...over,
  }) as ScheduledTransaction;

const open = async (
  transaction: ScheduledTransaction | null,
  savedReceived?: number,
) => {
  const onSubmit = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <AddEditScheduledTransactionDialog
          isOpen
          onOpenChange={() => {}}
          transaction={transaction}
          savedReceived={savedReceived}
          onSubmit={onSubmit}
          isSubmitting={false}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // The form is loaded lazily, so it shows a moment later.
  await screen.findByRole("dialog");
  return onSubmit;
};

const tab = (name: string) => screen.getByRole("tab", { name });
const save = () =>
  fireEvent.click(
    screen.getByRole("button", { name: /save|add transaction/i }),
  );

describe("the scheduled window", () => {
  it("opens a linked transfer on the Transfer tab, which cannot be left", async () => {
    await open(schedule({ transfer_id: "t1", category: "Transfer" }));
    expect(tab("Transfer")).toHaveAttribute("aria-selected", "true");
    expect(tab("Expense")).toBeDisabled();
  });

  it("keeps a normal payment to an account-named payee, and its interval", async () => {
    const onSubmit = await open(schedule({ single_sided: true }));
    expect(tab("Expense")).toHaveAttribute("aria-selected", "true");
    expect(tab("Transfer")).toBeEnabled();
    save();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      date: "2030-01-15",
      vendor: "Broker",
      category: "Investments",
      amount: -2000,
      frequency: "3m",
      frequency_value: 3,
      frequency_unit: "m",
      single_sided: true,
      currency: "EUR",
    });
  });

  it("shows both amounts across currencies and keeps the saved one", async () => {
    const onSubmit = await open(
      schedule({
        vendor: "Dollars",
        transfer_id: "t1",
        category: "Transfer",
      }),
      2345,
    );
    const received = await screen.findByLabelText(/receiving|received/i);
    await waitFor(() => expect(received).toHaveValue("2345"));
    save();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      receivingAmount: 2345,
      single_sided: false,
    });
  });

  const daysAgo = (days: number) =>
    format(subDays(new Date(), days), "yyyy-MM-dd'T'12:00:00");

  it("asks about a payment it missed, and records it when told to", async () => {
    const onSubmit = await open(
      schedule({ id: "", date: daysAgo(3), frequency: "1w", end_date: null }),
    );
    save();
    const ask = await screen.findByRole("alertdialog", {
      name: /^Also record the payment of/,
    });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(
      within(ask).getByRole("button", { name: "Record and schedule" }),
    );
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      date: format(addDays(new Date(), 4), "yyyy-MM-dd"),
      recordDates: [daysAgo(3).slice(0, 10)],
    });
  });

  it("only schedules when the missed payments are already recorded", async () => {
    const onSubmit = await open(
      schedule({ id: "", date: daysAgo(10), frequency: "1w", end_date: null }),
    );
    save();
    await screen.findByText("Also record the 2 missed payments?");
    fireEvent.click(screen.getByRole("button", { name: "Only schedule" }));
    expect(onSubmit.mock.calls[0][0].recordDates).toBeUndefined();
    expect(onSubmit.mock.calls[0][0].date).toBe(
      format(addDays(new Date(), 4), "yyyy-MM-dd"),
    );
  });

  it("refuses a start more than a year ago", async () => {
    const onSubmit = await open(schedule({ id: "", date: daysAgo(800) }));
    save();
    expect(
      await screen.findByText("Choose a date within the last year"),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("lets a late start be picked for a new schedule only", async () => {
    await open(null);
    fireEvent.click(screen.getByRole("button", { name: /^Start date:/ }));
    const yesterday = subDays(new Date(), 1);
    const days = await screen.findAllByRole("button", {
      name: new RegExp(format(yesterday, "MMMM do, yyyy")),
    });
    expect(days[0]).toBeEnabled();
  });
});

describe("the date of a saved schedule", () => {
  it("is called the next date, since earlier ones are already recorded", async () => {
    await open(schedule());
    expect(
      screen.getByRole("button", { name: /^Next date:/ }),
    ).toBeInTheDocument();
  });
});
