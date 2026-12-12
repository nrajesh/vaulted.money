import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { TransactionsProvider, useTransactions } from "./TransactionsContext";

/* The add dialog attaches a bill to the transaction addTransaction returns. */

const provider = new LocalDataProvider();

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => provider,
}));
vi.mock("./CurrencyContext", () => ({
  useCurrency: () => ({
    convertBetweenCurrencies: (amount: number) => amount,
    selectedCurrency: "EUR",
    setCurrency: vi.fn(),
  }),
}));
vi.mock("./LedgerContext", () => ({
  useLedger: () => ({
    activeLedger: { id: "home", name: "Home", currency: "EUR" },
    refreshLedgers: vi.fn(),
  }),
}));
vi.mock("@/hooks/useContinuitySync", () => ({
  useContinuitySync: () => ({ triggerExport: vi.fn() }),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    <TransactionsProvider>{children}</TransactionsProvider>
  </QueryClientProvider>
);

const bill = (transactionId: string) => ({
  transaction_id: transactionId,
  file_name: "bill.pdf",
  mime_type: "application/pdf" as const,
  size_bytes: 3,
  original_size_bytes: 3,
  sha256: "h",
  data: new Uint8Array([1, 2, 3]).buffer,
});

describe("addTransaction returns the new transaction for its bill", () => {
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
  });

  it("a purchase", async () => {
    const { result } = renderHook(() => useTransactions(), { wrapper });
    let added: { id: string; vendor: string } | undefined;
    await act(async () => {
      added = await result.current.addTransaction({
        date: "2026-01-15",
        amount: -12,
        account: "Checking",
        vendor: "Bakery",
        category: "Food",
      });
    });
    expect(added?.vendor).toBe("Bakery");
    await provider.saveAttachment(bill(added!.id));
    expect(await provider.getAttachment(added!.id)).toBeDefined();
  });

  it("a transfer: the leg in the account the dialog shows", async () => {
    await provider.ensurePayeeExists("Checking", true, "home");
    await provider.ensurePayeeExists("Savings", true, "home");
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() => expect(result.current.accounts.length).toBe(2));
    let added: { id: string; account: string } | undefined;
    await act(async () => {
      added = await result.current.addTransaction({
        date: "2026-01-15",
        amount: -50,
        account: "Checking",
        vendor: "Savings",
        category: "Transfer",
      });
    });
    expect(added?.account).toBe("Checking");
    const stored = await provider.getTransactionById(added!.id);
    expect(stored?.transfer_id).toBeTruthy();
  });
});
