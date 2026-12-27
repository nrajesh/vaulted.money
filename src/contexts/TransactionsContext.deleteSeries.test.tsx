import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { TransactionsProvider, useTransactions } from "./TransactionsContext";

/*
 * "Delete series" on a transaction that already happened removes it and its
 * schedule as one step: hidden together, and one Undo brings both back.
 */

const UNDO_DELAY_MS = 7000;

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

const seed = async () => {
  const row = {
    user_id: "home",
    account: "Bank",
    vendor: "Gym",
    category: "Fun",
    amount: -20,
    currency: "EUR",
  };
  const add = (date: string, recurrence_id: string) =>
    provider.addTransaction({ ...row, date, recurrence_id });
  const schedule = await provider.addScheduledTransaction({
    ...row,
    date: "2090-02-05T12:00:00",
    frequency: "1m",
  });
  const earlier = await add("2025-12-05T12:00:00", schedule.id);
  const latest = await add("2026-01-05T12:00:00", schedule.id);
  return { schedule, earlier, latest };
};

const stored = async () => ({
  schedules: await db.scheduled_transactions.count(),
  transactions: (await db.transactions.toArray()).map((t) =>
    t.date.slice(0, 7),
  ),
});

describe("deleting a transaction with its series", () => {
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout"],
      shouldAdvanceTime: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const start = async () => {
    const seeded = await seed();
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() => {
      expect(result.current.transactions).toHaveLength(2);
      expect(result.current.scheduledTransactions).toHaveLength(1);
    });
    await act(() =>
      result.current.deleteMultipleScheduledTransactions(
        [seeded.schedule.id],
        [seeded.latest.id],
      ),
    );
    expect(result.current.transactions).toHaveLength(1);
    expect(result.current.scheduledTransactions).toHaveLength(0);
    return result;
  };

  it("keeps what was made earlier", async () => {
    await start();
    await act(() => vi.advanceTimersByTimeAsync(UNDO_DELAY_MS));
    await waitFor(async () =>
      expect(await stored()).toEqual({
        schedules: 0,
        transactions: ["2025-12"],
      }),
    );
  });

  it("one Undo brings back both", async () => {
    const result = await start();
    act(() => {
      fireEvent.keyDown(document.body, { key: "z", metaKey: true });
    });
    expect(result.current.transactions).toHaveLength(2);
    expect(result.current.scheduledTransactions).toHaveLength(1);
    await act(() => vi.advanceTimersByTimeAsync(UNDO_DELAY_MS));
    expect(await stored()).toMatchObject({ schedules: 1 });
    expect((await stored()).transactions).toHaveLength(2);
  });
});
