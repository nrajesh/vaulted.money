import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { db } from "@/lib/dexieDB";
import { formatDateToYYYYMMDD } from "@/lib/utils";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { TransactionsProvider, useTransactions } from "./TransactionsContext";

/* The day picked in the form is the day shown, wherever the device is. */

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

const originalTimeZone = process.env.TZ;

describe("transaction dates west of UTC", () => {
  beforeEach(async () => {
    process.env.TZ = "America/Denver"; // UTC-7 in December
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
  });
  afterEach(() => {
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });

  it("adds a transaction on the day that was picked", async () => {
    const { result } = renderHook(() => useTransactions(), { wrapper });
    let saved: { id: string; date: string } | undefined;
    await act(async () => {
      saved = (await result.current.addTransaction({
        date: "2026-12-21",
        amount: -12,
        account: "Checking",
        vendor: "Cafe",
        category: "Food",
        sub_category: "",
        remarks: "",
      })) as { id: string; date: string };
    });
    expect(formatDateToYYYYMMDD(saved!.date)).toBe("2026-12-21");
    const [stored] = await provider.getTransactions("home");
    expect(formatDateToYYYYMMDD(stored.date)).toBe("2026-12-21");
  });

  it("keeps the day picked when a transaction is edited", async () => {
    const original = await provider.addTransaction({
      user_id: "home",
      date: new Date(2026, 11, 10, 12).toISOString(),
      amount: -12,
      currency: "EUR",
      account: "Checking",
      vendor: "Cafe",
      category: "Food",
    });
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() => expect(result.current.transactions).toHaveLength(1));
    await act(async () => {
      await result.current.updateTransaction({
        ...original,
        date: "2026-12-21",
      });
    });
    const stored = await provider.getTransactionById(original.id);
    expect(formatDateToYYYYMMDD(stored!.date)).toBe("2026-12-21");
  });
});
