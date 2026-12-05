import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { TransactionsProvider, useTransactions } from "./TransactionsContext";

/*
 * Deleting several budgets at once (Budgets page, Select All) is one step: all
 * of them are hidden together, and one Undo (the toast button or Cmd/Ctrl+Z)
 * brings all of them back. Cmd/Ctrl+Z inside a text field must leave the
 * delete alone, because there it undoes the typing.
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

const seedBudgets = async () => {
  for (const name of ["Food", "Fuel", "Fun"]) {
    await provider.addBudget({
      user_id: "home",
      budget_scope: "sub_category",
      category_id: "",
      category_name: name,
      budget_scope_name: name,
      target_amount: 40,
      currency: "EUR",
      start_date: "2026-01-01T00:00:00.000Z",
      end_date: null,
      frequency: "Monthly",
    });
  }
  return (await provider.getBudgetsWithSpending("home")).map((b) => b.id);
};

const storedBudgetCount = async () =>
  (await provider.getBudgetsWithSpending("home")).length;

describe("TransactionsContext deleteBudgets", () => {
  beforeEach(async () => {
    await db.open();
    await db.transaction("rw", db.tables, async () => {
      await Promise.all(db.tables.map((table) => table.clear()));
    });
    // Fake only the undo timer; time still advances so IndexedDB keeps working.
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout"],
      shouldAdvanceTime: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("hides every budget at once and deletes them for real after the undo window", async () => {
    const ids = await seedBudgets();
    const { result } = renderHook(() => useTransactions(), { wrapper });

    act(() => result.current.deleteBudgets(ids));
    expect([...result.current.hiddenBudgetIds].sort()).toEqual([...ids].sort());
    expect(await storedBudgetCount()).toBe(3);

    await act(() => vi.advanceTimersByTimeAsync(UNDO_DELAY_MS));
    await waitFor(async () => expect(await storedBudgetCount()).toBe(0));
  });

  it("one Undo (Cmd+Z outside a text field) brings back the whole batch", async () => {
    const ids = await seedBudgets();
    const { result } = renderHook(() => useTransactions(), { wrapper });

    act(() => result.current.deleteBudgets(ids));
    act(() => {
      fireEvent.keyDown(document.body, { key: "z", metaKey: true });
    });
    expect(result.current.hiddenBudgetIds.size).toBe(0);

    await act(() => vi.advanceTimersByTimeAsync(UNDO_DELAY_MS));
    expect(await storedBudgetCount()).toBe(3);
  });

  it.each(["input", "textarea"])(
    "Cmd+Z in a %s does not undo the delete",
    async (tag) => {
      const ids = await seedBudgets();
      const { result } = renderHook(() => useTransactions(), { wrapper });
      const field = document.body.appendChild(document.createElement(tag));

      act(() => result.current.deleteBudgets(ids));
      act(() => {
        fireEvent.keyDown(field, { key: "z", metaKey: true });
        fireEvent.keyDown(field, { key: "z", ctrlKey: true });
      });
      expect(result.current.hiddenBudgetIds.size).toBe(3);
      field.remove();
    },
  );
});
