import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useTransactionFormLogic } from "./useTransactionFormLogic";

/* A payee named like an account: a transfer, or a normal payment. */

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

describe("Transfer between my accounts, in the transaction form", () => {
  it("is not offered for an ordinary payee", async () => {
    const view = open(null);
    await chooseVendor(view, "Landlord");
    expect(view.result.current.canChooseTransfer).toBe(false);
    expect(view.result.current.isTransfer).toBe(false);
  });

  it("is on by default for a new entry whose payee is an account", async () => {
    const view = open(null);
    await chooseVendor(view, "Broker");
    expect(view.result.current.canChooseTransfer).toBe(true);
    expect(view.result.current.transferChoice).toBe(true);
    expect(view.result.current.isTransfer).toBe(true);
    expect(view.result.current.isCategoryLocked).toBe(true);
  });

  it("turned off is a normal payment: category free, income allowed", async () => {
    const view = open(null);
    await chooseVendor(view, "Broker");
    await act(async () => view.result.current.setTransferChoice(false));
    expect(view.result.current.isTransfer).toBe(false);
    expect(view.result.current.isCategoryLocked).toBe(false);
    await waitFor(() =>
      expect(view.result.current.form.getValues("category")).not.toBe(
        "Transfer",
      ),
    );
  });

  it("goes back on when another account is chosen as the payee", async () => {
    const view = open(null);
    await chooseVendor(view, "Broker");
    await act(async () => view.result.current.setTransferChoice(false));
    await chooseVendor(view, "Checking");
    expect(view.result.current.transferChoice).toBe(true);
  });

  it("is not offered when editing a saved transaction", async () => {
    const view = open({
      id: "t1",
      account: "Checking",
      vendor: "Broker",
      category: "Transfer",
      amount: -5,
      transfer_id: "x",
    });
    await waitFor(() =>
      expect(view.result.current.form.getValues("vendor")).toBe("Broker"),
    );
    expect(view.result.current.canChooseTransfer).toBe(false);
    expect(view.result.current.isTransfer).toBe(true);
  });

  it("starts off for a copy of a row that was not a linked transfer", async () => {
    const view = open({
      account: "Checking",
      vendor: "Broker",
      category: "Investments",
      amount: -5,
      singleSided: true,
    });
    await waitFor(() =>
      expect(view.result.current.form.getValues("vendor")).toBe("Broker"),
    );
    expect(view.result.current.canChooseTransfer).toBe(true);
    expect(view.result.current.transferChoice).toBe(false);
    expect(view.result.current.isTransfer).toBe(false);
  });

  it("still infers the other account for a saved transfer with no payee text, and offers no switch", async () => {
    stable.transactions.transactions = [
      { id: "t2", transfer_id: "x", account: "Broker" },
    ];
    try {
      const view = open({
        id: "t1",
        account: "Checking",
        vendor: "",
        category: "Transfer",
        amount: -5,
        transfer_id: "x",
      });
      await waitFor(() =>
        expect(view.result.current.form.getValues("vendor")).toBe("Broker"),
      );
      expect(view.result.current.canChooseTransfer).toBe(false);
      expect(view.result.current.isTransfer).toBe(true);
    } finally {
      stable.transactions.transactions = [];
    }
  });
});
