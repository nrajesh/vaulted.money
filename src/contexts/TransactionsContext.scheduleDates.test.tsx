import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { db } from "@/lib/dexieDB";
import { formatDateToYYYYMMDD } from "@/lib/utils";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { TransactionsProvider, useTransactions } from "./TransactionsContext";

/* A schedule that starts today runs today, wherever the device is. */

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

const schedule = (date: string, frequency = "1m") =>
  provider.addScheduledTransaction({
    user_id: "home",
    account: "Checking",
    vendor: "Broker",
    category: "Investments",
    amount: -2000,
    currency: "EUR",
    date,
    frequency,
  });

describe("schedules that start today, west of UTC", () => {
  beforeEach(async () => {
    process.env.TZ = "America/Denver"; // UTC-7 in December
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    // 06:34 on 21 December in Denver, the time of the report.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-21T13:34:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });

  it.each([
    ["a plain day, as the form and older schedules store it", "2026-12-21"],
    ["local noon, as schedules are stored now", "2026-12-21T19:00:00.000Z"],
  ])("creates today's occurrence for %s", async (_label, date) => {
    await schedule(date);
    renderHook(() => useTransactions(), { wrapper });
    await waitFor(async () => {
      const created = await provider.getTransactions("home");
      expect(created).toHaveLength(1);
    });
    const [created] = await provider.getTransactions("home");
    expect(formatDateToYYYYMMDD(created.date)).toBe("2026-12-21");
    // And the schedule moved on one month, to the same day.
    await waitFor(async () => {
      const [next] = await provider.getScheduledTransactions("home");
      expect(formatDateToYYYYMMDD(next.date)).toBe("2027-01-21");
    });
  });

  it("does not create tomorrow's occurrence early", async () => {
    await schedule("2026-12-22");
    renderHook(() => useTransactions(), { wrapper });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(await provider.getTransactions("home")).toHaveLength(0);
  });
});
