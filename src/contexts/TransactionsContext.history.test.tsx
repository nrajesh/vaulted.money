import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { TransactionsProvider, useTransactions } from "./TransactionsContext";

/* Linking and duplicate cleanup leave a history entry. */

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

const add = (account: string, amount: number, recurrence_id?: string) =>
  provider.addTransaction({
    user_id: "home",
    date: "2026-01-15",
    amount,
    currency: "EUR",
    account,
    vendor: "Rent",
    category: "Home",
    recurrence_id,
  });

describe("history of linking and duplicate cleanup", () => {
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

  it("records both legs of a linked pair", async () => {
    const a = await add("Checking", -5);
    const b = await add("Savings", 5);
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await act(async () => {
      await result.current.linkTransferPairs([[a, b]]);
    });
    const [run] = await provider.listChangeRuns("home");
    expect(run.action).toBe("link_transfers");
    expect(run.rows).toHaveLength(2);
  });

  it("records a cleanup once the delete has really happened", async () => {
    await add("Checking", -5, "schedule-1");
    await add("Checking", -5, "schedule-1");
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() => expect(result.current.transactions).toHaveLength(2));
    await act(async () => {
      expect(await result.current.cleanUpDuplicates()).toBe(1);
    });
    expect(await provider.listChangeRuns("home")).toEqual([]);

    await act(() => vi.advanceTimersByTimeAsync(7000));

    await waitFor(async () =>
      expect(await provider.listChangeRuns("home")).toMatchObject([
        { action: "cleanup_duplicates", removed_count: 1, undoable: true },
      ]),
    );
  });
});

describe("an open history screen", () => {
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

  it("is told when a cleanup is recorded, so it stops showing an empty list", async () => {
    await add("Checking", -5, "schedule-1");
    await add("Checking", -5, "schedule-1");
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    // What the history screen holds when it was opened before the 7 seconds.
    client.setQueryData(["changeRuns", "home"], []);
    const { result } = renderHook(() => useTransactions(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={client}>
          <TransactionsProvider>{children}</TransactionsProvider>
        </QueryClientProvider>
      ),
    });
    await waitFor(() => expect(result.current.transactions).toHaveLength(2));
    await act(async () => {
      await result.current.cleanUpDuplicates();
    });
    expect(client.getQueryState(["changeRuns", "home"])?.isInvalidated).toBe(
      false,
    );

    await act(() => vi.advanceTimersByTimeAsync(7000));

    await waitFor(() =>
      expect(client.getQueryState(["changeRuns", "home"])?.isInvalidated).toBe(
        true,
      ),
    );
  });
});

describe("categories on linked transfers", () => {
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
  });

  const both = async () =>
    (await provider.getTransactions("home"))
      .sort((x, y) => x.amount - y.amount)
      .map((t) => t.category);

  const pair = async () => {
    const out = await add("Checking", -5);
    const back = await add("Savings", 5);
    await provider.updateTransaction({ ...back, category: "Savings goal" });
    return [out.id, back.id] as const;
  };

  const setup = async () => {
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() => expect(result.current.transactions).toHaveLength(2));
    return result;
  };

  it("keeps both categories when linked by hand", async () => {
    const [outId, backId] = await pair();
    const result = await setup();
    await act(async () => {
      await result.current.linkTransactions(outId, backId);
    });
    expect(await both()).toEqual(["Home", "Savings goal"]);
  });

  it("copies a category to the other side only when it was changed", async () => {
    const [outId, backId] = await pair();
    await provider.linkTransactionsAsTransfer(outId, backId, undefined, {
      keepCategories: true,
    });
    const result = await setup();
    const out = () => result.current.transactions.find((t) => t.id === outId)!;

    await act(async () => {
      await result.current.updateTransaction({ ...out(), remarks: "note" });
    });
    expect(await both()).toEqual(["Home", "Savings goal"]);

    await act(async () => {
      await result.current.updateTransaction({ ...out(), category: "Rent" });
    });
    expect(await both()).toEqual(["Rent", "Rent"]);
  });
});

describe("saving one side of a linked pair", () => {
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
  });

  // The payee is not the other account's name, as with imported pairs.
  const linked = async () => {
    const out = await add("Checking", -5);
    const back = await add("Savings", 5);
    await provider.linkTransactionsAsTransfer(out.id, back.id);
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() => expect(result.current.transactions).toHaveLength(2));
    const edit = (changes: object) =>
      act(async () => {
        await result.current.updateTransaction({
          ...result.current.transactions.find((t) => t.id === out.id)!,
          ...changes,
        });
      });
    const other = async () => (await provider.getTransactionById(back.id))!;
    return { edit, other };
  };

  it("leaves the other side's account and payee alone", async () => {
    const { edit, other } = await linked();
    await edit({ remarks: "note" });
    expect(await other()).toMatchObject({
      account: "Savings",
      vendor: "Rent",
      amount: 5,
      remarks: "note",
    });
  });

  it("still mirrors a changed amount", async () => {
    const { edit, other } = await linked();
    await edit({ amount: -8 });
    expect(await other()).toMatchObject({ account: "Savings", amount: 8 });
  });
});
