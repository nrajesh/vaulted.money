import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useTransactionFormLogic } from "./useTransactionFormLogic";

/* Expense, Income or Transfer: what the form opens as, and what is locked. */

// Stable values: a new array on every render would loop the hook's effects.
const stable = vi.hoisted(() => ({
  transactions: {
    accountCurrencyMap: new Map([
      ["Checking", "EUR"],
      ["Broker", "EUR"],
    ]),
    accounts: [{ name: "Checking" }, { name: "Broker" }],
    transactions: [] as unknown[],
  },
  currency: {
    currencySymbols: { EUR: "€" } as Record<string, string>,
    convertBetweenCurrencies: ((amount) => amount) as (
      amount: number,
      from?: string,
    ) => number,
    selectedCurrency: "EUR",
  },
  ledger: { activeLedger: { id: "home" } },
  provider: { getAccountCurrency: async () => "EUR" },
}));

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => stable.transactions,
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => stable.currency,
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => stable.ledger,
}));
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => stable.provider,
}));

const open = (transactionToEdit: Record<string, unknown> | null) =>
  renderHook(
    (props: { edit: Record<string, unknown> | null }) =>
      useTransactionFormLogic({
        transactionToEdit: props.edit,
        isOpen: true,
      }),
    { initialProps: { edit: transactionToEdit } },
  );

const chooseVendor = async (view: ReturnType<typeof open>, vendor: string) => {
  await act(async () => {
    view.result.current.form.setValue("vendor", vendor);
  });
};

const opened = async (edit: Record<string, unknown>) => {
  const view = open(edit);
  await waitFor(() =>
    expect(view.result.current.form.getValues("vendor")).toBe("Broker"),
  );
  return view.result.current;
};
const saved = {
  id: "t1",
  account: "Checking",
  vendor: "Broker",
  category: "Investments",
  amount: -5,
};

describe("the type a transaction form opens with", () => {
  it("is an expense for a new entry, and a payee named like an account does not change that", async () => {
    const view = open(null);
    await chooseVendor(view, "Broker");
    expect(view.result.current.transactionType).toBe("expense");
    expect(view.result.current.isTransfer).toBe(false);
    expect(view.result.current.lockedType).toBeNull();
  });

  it("locks the category once Transfer is chosen", async () => {
    const view = open(null);
    await act(async () => view.result.current.setTransactionType("transfer"));
    await chooseVendor(view, "Broker");
    expect(view.result.current.isCategoryLocked).toBe(true);
  });

  it("stays a transfer for a saved linked pair, on either side", async () => {
    const out = await opened({ ...saved, transfer_id: "x" });
    expect(out.transactionType).toBe("transfer");
    expect(out.lockedType).toBe("transfer");
    expect(out.isIncomingLeg).toBe(false);

    const into = await opened({ ...saved, amount: 5, transfer_id: "x" });
    expect(into.isIncomingLeg).toBe(true);
  });

  it("keeps a saved payment to an account-named payee a payment", async () => {
    const result = await opened(saved);
    expect(result.transactionType).toBe("expense");
    expect(result.lockedType).toBe("not-transfer");
  });

  it("copies a normal payment as a payment, and an unmarked one as a transfer", async () => {
    const { id: _id, ...copy } = saved;
    expect((await opened({ ...copy, singleSided: true })).transactionType).toBe(
      "expense",
    );
    expect((await opened(copy)).transactionType).toBe("transfer");
  });

  it("still infers the other account for a saved transfer with no payee text", async () => {
    stable.transactions.transactions = [
      { id: "t2", transfer_id: "x", account: "Broker" },
    ];
    try {
      const result = await opened({ ...saved, vendor: "", transfer_id: "x" });
      expect(result.isTransfer).toBe(true);
    } finally {
      stable.transactions.transactions = [];
    }
  });
});

describe("a saved transfer between two currencies", () => {
  const link = { transfer_id: "x", category: "Transfer", date: "2026-12-28" };
  const euros = {
    ...link,
    id: "out",
    account: "Hub",
    vendor: "Flat",
    amount: -120,
    currency: "EUR",
  };
  const rupees = {
    ...link,
    id: "in",
    account: "Flat",
    vendor: "Hub",
    amount: 10500.45,
    currency: "INR",
  };

  beforeEach(() => {
    stable.transactions.accountCurrencyMap.set("Hub", "EUR").set("Flat", "INR");
    stable.transactions.transactions = [euros, rupees];
    stable.currency.currencySymbols.INR = "₹";
    // Today's rate, not the one of the day itself.
    stable.currency.convertBetweenCurrencies = (amount, from) =>
      from === "EUR" ? amount * 90.76 : amount / 90.76;
  });
  afterEach(() => {
    stable.transactions.transactions = [];
    stable.currency.convertBetweenCurrencies = (amount) => amount;
  });

  it.each([
    [euros, 10500.45, "€"],
    [rupees, 120, "₹"],
  ])("shows what really moved on both sides", async (edit, other, symbol) => {
    const view = open(edit);
    await waitFor(() =>
      expect(view.result.current.form.getValues("receivingAmount")).toBe(other),
    );
    expect(view.result.current.accountCurrencySymbol).toBe(symbol);
    // Opened again: the currency sign used to fall back to the ledger's.
    view.rerender({ edit: { ...edit } });
    await act(async () => {});
    expect(view.result.current.accountCurrencySymbol).toBe(symbol);
    expect(view.result.current.form.getValues("receivingAmount")).toBe(other);
  });

  it("works it out again once the amount is changed", async () => {
    const view = open(euros);
    await act(async () => view.result.current.form.setValue("amount", 100));
    await waitFor(() =>
      expect(view.result.current.form.getValues("receivingAmount")).toBe(9076),
    );
  });
});
