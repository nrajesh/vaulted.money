import { describe, expect, it, vi } from "vitest";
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
    convertBetweenCurrencies: (amount: number) => amount,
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
