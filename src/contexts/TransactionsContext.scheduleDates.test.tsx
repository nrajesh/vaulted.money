import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { db } from "@/lib/dexieDB";
import { formatDateToYYYYMMDD } from "@/lib/utils";
import { undoRun } from "@/utils/changeHistory";
import { missedPayments, settleMissed } from "@/utils/missedPayments";
import { catchUp, clockWentBack } from "@/utils/scheduleUtils";
import { continuitySync } from "@/utils/continuitySync";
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
const { triggerExport } = vi.hoisted(() => ({ triggerExport: vi.fn() }));
vi.mock("@/hooks/useContinuitySync", () => ({
  useContinuitySync: () => ({ triggerExport }),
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

/* Added before the first sync, a due payment looked like an edit made here. */
describe("due payments and sync", () => {
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    // Let the last pass finish before the next test clears the tables.
    await new Promise((resolve) => setTimeout(resolve, 400));
  });

  it("adds a due payment only once the first sync is done", async () => {
    let syncDone = () => {};
    const firstSync = new Promise<void>((resolve) => {
      syncDone = resolve;
    });
    vi.spyOn(continuitySync, "whenCaughtUp").mockReturnValue(firstSync);
    await schedule(new Date().toISOString());
    renderHook(() => useTransactions(), { wrapper });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(await provider.getTransactions("home")).toHaveLength(0);
    syncDone();
    await waitFor(async () =>
      expect(await provider.getTransactions("home")).toHaveLength(1),
    );
  });

  /* Closed after the entry was saved, but before its schedule moved on. */
  it("does not add a payment again that is already in the books", async () => {
    await schedule(new Date().toISOString());
    const [due] = await provider.getScheduledTransactions("home");
    const first = renderHook(() => useTransactions(), { wrapper });
    await waitFor(async () => {
      const [moved] = await provider.getScheduledTransactions("home");
      expect(moved.date).not.toBe(due.date);
    });
    first.unmount();
    await provider.updateScheduledTransaction(due);
    renderHook(() => useTransactions(), { wrapper });
    await waitFor(async () => {
      const [moved] = await provider.getScheduledTransactions("home");
      expect(moved.date).not.toBe(due.date);
    });
    expect(await provider.getTransactions("home")).toHaveLength(1);
  });

  it("does not add a transfer again when only its second half is still due", async () => {
    await provider.ensurePayeeExists("Checking", true, "home");
    await provider.ensurePayeeExists("Broker", true, "home");
    const half = (account: string, vendor: string, amount: number) =>
      provider.addScheduledTransaction({
        user_id: "home",
        account,
        vendor,
        category: "Transfer",
        amount,
        currency: "EUR",
        date: new Date().toISOString(),
        frequency: "1m",
        transfer_id: "pair",
      });
    await half("Checking", "Broker", -2000);
    await half("Broker", "Checking", 2000);
    const before = await provider.getScheduledTransactions("home");
    const allMoved = async () => {
      const now = await provider.getScheduledTransactions("home");
      expect(now.every((row) => row.date !== before[0].date)).toBe(true);
    };
    const first = renderHook(() => useTransactions(), { wrapper });
    await waitFor(allMoved);
    expect(await provider.getTransactions("home")).toHaveLength(2);
    first.unmount();
    const [posted] = await provider.getTransactions("home");
    const other = before.find((row) => row.id !== posted.recurrence_id);
    await provider.updateScheduledTransaction(other!);
    renderHook(() => useTransactions(), { wrapper });
    await waitFor(allMoved);
    expect(await provider.getTransactions("home")).toHaveLength(2);
  });

  /* On a slow phone the schedules are read before the accounts. */
  it("adds both sides of a transfer when the accounts load last", async () => {
    await provider.ensurePayeeExists("Checking", true, "home");
    await provider.ensurePayeeExists("Broker", true, "home");
    await schedule(new Date().toISOString());
    const read = provider.getAllAccounts.bind(provider);
    vi.spyOn(provider, "getAllAccounts").mockImplementation(async (id) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return read(id);
    });
    renderHook(() => useTransactions(), { wrapper });
    await waitFor(async () => {
      const [moved] = await provider.getScheduledTransactions("home");
      expect(new Date(moved.date) > new Date(Date.now() + 864e5)).toBe(true);
    });
    expect(await provider.getTransactions("home")).toHaveLength(2);
  });

  it("adds a payment that fell due while the app stayed open", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date(2026, 11, 21, 20));
      await schedule("2026-12-22");
      const view = renderHook(() => useTransactions(), { wrapper });
      await waitFor(() =>
        expect(view.result.current.scheduledTransactions).toHaveLength(1),
      );
      vi.setSystemTime(new Date(2026, 11, 22, 8));
      document.dispatchEvent(new Event("visibilitychange"));
      await waitFor(async () =>
        expect(await provider.getTransactions("home")).toHaveLength(1),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});

/* It has one date only; it used to come back every month (Local API, CLI). */
describe("one-time schedules", () => {
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 21, 8));
  });
  afterEach(async () => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    vi.useRealTimers();
  });

  it.each([
    ["is added once on its day", "2026-12-21", 1],
    ["is not added later when its day was missed", "2026-12-10", 0],
  ])("%s", async (_label, date, entries) => {
    await schedule(date, "One-time");
    const first = renderHook(() => useTransactions(), { wrapper });
    await waitFor(async () => {
      const [moved] = await provider.getScheduledTransactions("home");
      expect(formatDateToYYYYMMDD(moved.date)).not.toBe(date);
    });
    first.unmount();

    const [moved] = await provider.getScheduledTransactions("home");
    vi.setSystemTime(new Date(`${formatDateToYYYYMMDD(moved.date)}T12:00:00`));
    renderHook(() => useTransactions(), { wrapper });
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(await provider.getTransactions("home")).toHaveLength(entries);
  });
});

it("tells sync when a date is skipped", async () => {
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
  const day = new Date();
  day.setDate(day.getDate() + 5);
  await schedule(day.toISOString());
  const { result } = renderHook(() => useTransactions(), { wrapper });
  await waitFor(() =>
    expect(result.current.scheduledTransactions).toHaveLength(1),
  );
  const [saved] = result.current.scheduledTransactions;
  triggerExport.mockClear();
  await act(() =>
    result.current.deleteMultipleTransactions([
      {
        id: `proj_${saved.id}_1`,
        is_projected: true,
        recurrence_id: saved.id,
        date: saved.date,
      },
    ]),
  );
  const [skipped] = await provider.getScheduledTransactions("home");
  expect(skipped.ignored_dates).toHaveLength(1);
  expect(triggerExport).toHaveBeenCalled();
});

/* A payee that shares an account's name: a transfer, or a normal payment. */
describe("schedules to a payee named like an account", () => {
  // A pass that is still moving schedules on would write its rows back after
  // the next test cleared the tables.
  afterEach(() => new Promise((resolve) => setTimeout(resolve, 400)));
  beforeEach(async () => {
    process.env.TZ = originalTimeZone ?? "UTC";
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    await provider.ensurePayeeExists("Checking", true, "home");
    await provider.ensurePayeeExists("Broker", true, "home");
  });

  const due = (extra: Record<string, unknown> = {}) => ({
    user_id: "home",
    account: "Checking",
    vendor: "Broker",
    category: "Investments",
    amount: -2000,
    currency: "EUR",
    date: new Date().toISOString(),
    frequency: "1m",
    ...extra,
  });

  const addSchedule = async (extra?: Record<string, unknown>) => {
    const view = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() => expect(view.result.current.accounts).toHaveLength(2));
    await act(async () => {
      await view.result.current.addScheduledTransaction(due(extra) as never);
    });
    return view;
  };

  it("makes a linked pair of schedules when it is a transfer", async () => {
    await addSchedule();
    const rows = await provider.getScheduledTransactions("home");
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.transfer_id)).toBe(true);
  });

  it("makes one plain schedule when it is a normal payment", async () => {
    await addSchedule({ single_sided: true });
    const rows = await provider.getScheduledTransactions("home");
    expect(rows).toHaveLength(1);
    expect(rows[0].transfer_id).toBeFalsy();
    expect(rows[0].single_sided).toBe(true);
    expect(rows[0].category).toBe("Investments");
  });

  it("posts a due transfer once, not once per schedule", async () => {
    await addSchedule();
    await waitFor(async () => {
      expect((await provider.getTransactions("home")).length).toBeGreaterThan(
        0,
      );
    });
    await new Promise((resolve) => setTimeout(resolve, 400));
    const posted = await provider.getTransactions("home");
    expect(posted).toHaveLength(2);
    expect(new Set(posted.map((row) => row.transfer_id)).size).toBe(1);
    // Both schedules moved on.
    const next = await provider.getScheduledTransactions("home");
    expect(next.every((row) => new Date(row.date) > new Date())).toBe(true);
  });

  it("posts both sides when a saved pair still has the bank's payee text", async () => {
    const pair = { transfer_id: "t1", category: "Transfer" };
    await provider.addScheduledTransaction(
      due({ ...pair, vendor: "SEPA OUT" }) as never,
    );
    await provider.addScheduledTransaction(
      due({
        ...pair,
        account: "Broker",
        vendor: "SEPA IN",
        amount: 2000,
      }) as never,
    );
    renderHook(() => useTransactions(), { wrapper });
    await waitFor(async () => {
      expect(await provider.getTransactions("home")).toHaveLength(2);
    });
    await new Promise((resolve) => setTimeout(resolve, 400));
    const posted = await provider.getTransactions("home");
    expect(posted.map((row) => [row.account, row.amount]).sort()).toEqual([
      ["Broker", 2000],
      ["Checking", -2000],
    ]);
    expect(new Set(posted.map((row) => row.transfer_id)).size).toBe(1);
  });

  it("posts a due normal payment as one transaction in its own category", async () => {
    await addSchedule({ single_sided: true });
    await waitFor(async () => {
      expect((await provider.getTransactions("home")).length).toBeGreaterThan(
        0,
      );
    });
    await new Promise((resolve) => setTimeout(resolve, 400));
    const posted = await provider.getTransactions("home");
    expect(posted).toHaveLength(1);
    expect(posted[0]).toMatchObject({
      account: "Checking",
      vendor: "Broker",
      category: "Investments",
      amount: -2000,
    });
    expect(posted[0].transfer_id).toBeFalsy();
  });
});

describe("repeating transfers between currencies", () => {
  afterEach(() => new Promise((resolve) => setTimeout(resolve, 400)));
  beforeEach(async () => {
    process.env.TZ = originalTimeZone ?? "UTC";
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    await provider.ensurePayeeExists("Euro", true, "home", { currency: "EUR" });
    await provider.ensurePayeeExists("Dollar", true, "home", {
      currency: "USD",
    });
  });

  it("schedules and posts each side in its own money", async () => {
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() => expect(result.current.accounts).toHaveLength(2));

    await act(() =>
      result.current.addScheduledTransaction({
        user_id: "home",
        account: "Euro",
        vendor: "Dollar",
        category: "Transfer",
        amount: -100,
        receivingAmount: 108,
        currency: "EUR",
        date: formatDateToYYYYMMDD(new Date()),
        frequency: "1m",
      }),
    );

    await waitFor(async () => {
      const posted = await provider.getTransactions("home");
      expect(
        posted.map((t) => [t.account, t.amount, t.currency]).sort(),
      ).toEqual([
        ["Dollar", 108, "USD"],
        ["Euro", -100, "EUR"],
      ]);
    });
  });
});

/* A schedule entered a few days late, with its missed payment recorded too. */
describe("schedules entered late", () => {
  afterEach(() => new Promise((resolve) => setTimeout(resolve, 400)));
  beforeEach(async () => {
    process.env.TZ = originalTimeZone ?? "UTC";
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    await provider.ensurePayeeExists("Checking", true, "home");
    await provider.ensurePayeeExists("Savings", true, "home");
  });

  const add = async (vendor: string, singleSided: boolean) => {
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() => expect(result.current.accounts).toHaveLength(2));
    await act(() =>
      result.current.addScheduledTransaction({
        user_id: "home",
        account: "Checking",
        vendor,
        category: "Bills",
        amount: -40,
        currency: "EUR",
        date: "2099-01-27T12:00:00",
        frequency: "1m",
        single_sided: singleSided,
        recordDates: ["2026-11-27", "2026-12-27"],
      }),
    );
    return {
      transactions: await provider.getTransactions("home"),
      schedules: await provider.getScheduledTransactions("home"),
    };
  };

  it("records each missed payment as part of the series", async () => {
    const { transactions, schedules } = await add("Landlord", true);
    expect(schedules).toHaveLength(1);
    expect(schedules[0]).not.toHaveProperty("recordDates");
    expect(transactions.map((entry) => entry.date).sort()).toEqual([
      "2026-11-27T12:00:00",
      "2026-12-27T12:00:00",
    ]);
    for (const entry of transactions)
      expect(entry).toMatchObject({
        amount: -40,
        vendor: "Landlord",
        recurrence_id: schedules[0].id,
      });
  });

  it("records both sides of a missed transfer", async () => {
    const { transactions, schedules } = await add("Savings", false);
    expect(schedules).toHaveLength(2);
    expect(transactions).toHaveLength(4);
    expect(transactions.reduce((sum, entry) => sum + entry.amount, 0)).toBe(0);
  });
});

/* A due day that passed while the app was closed used to vanish. */
describe("payments missed while the app was closed", () => {
  beforeEach(async () => {
    process.env.TZ = originalTimeZone ?? "UTC";
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 28, 9));
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    await provider.ensurePayeeExists("Checking", true, "home");
    await provider.ensurePayeeExists("Savings", true, "home");
  });
  afterEach(async () => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    vi.useRealTimers();
  });

  /** A schedule made well before the days it missed. */
  const waiting = async (fields: object = {}) => {
    vi.setSystemTime(new Date(2026, 5, 1, 9));
    const made = await provider.addScheduledTransaction({
      user_id: "home",
      account: "Checking",
      vendor: "Harbour Rentals",
      category: "Housing",
      amount: -950,
      currency: "EUR",
      date: "2026-12-26T12:00:00",
      frequency: "3m",
      ...fields,
    });
    vi.setSystemTime(new Date(2026, 11, 28, 9));
    return made;
  };
  const opened = async (count: number) => {
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(() =>
      expect(result.current.missedPayments).toHaveLength(count),
    );
    return result;
  };
  const days = async () =>
    (await provider.getScheduledTransactions("home")).map((s) =>
      formatDateToYYYYMMDD(s.date),
    );

  it("asks, and adds the payment on the day it was due", async () => {
    const made = await waiting();
    const result = await opened(1);
    expect(await provider.getTransactions("home")).toHaveLength(0);
    expect(await days()).toEqual(["2027-03-26"]);
    triggerExport.mockClear();
    await act(() =>
      result.current.settleMissedPayments(result.current.missedPayments, true),
    );
    const entries = await provider.getTransactions("home");
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      date: "2026-12-26T12:00:00",
      amount: -950,
      recurrence_id: made.id,
      is_scheduled_origin: true,
    });
    expect(triggerExport).toHaveBeenCalled();
    await waitFor(() => expect(result.current.missedPayments).toEqual([]));
  });

  it("leaves a skipped one out and does not ask again", async () => {
    await waiting();
    const result = await opened(1);
    await act(() =>
      result.current.settleMissedPayments(result.current.missedPayments, false),
    );
    await waitFor(() => expect(result.current.missedPayments).toEqual([]));
    expect(await provider.getTransactions("home")).toHaveLength(0);
    const [saved] = await provider.getScheduledTransactions("home");
    expect(saved.missed_dates).toEqual([]);
  });

  it("asks once for a transfer and adds both sides", async () => {
    const pair = { category: "Transfer", transfer_id: "pair" };
    await waiting({ ...pair, vendor: "Savings" });
    await waiting({
      ...pair,
      account: "Savings",
      vendor: "Checking",
      amount: 950,
    });
    const result = await opened(1);
    expect(result.current.missedPayments[0].schedule.amount).toBe(-950);
    await act(() =>
      result.current.settleMissedPayments(result.current.missedPayments, true),
    );
    const entries = await provider.getTransactions("home");
    expect(entries).toHaveLength(2);
    expect(entries[0].transfer_id).toBe(entries[1].transfer_id);
    expect(entries.reduce((sum, entry) => sum + entry.amount, 0)).toBe(0);
    for (const side of await provider.getScheduledTransactions("home"))
      expect(side.missed_dates).toEqual([]);
  });

  it("adds both of two equal payments answered together", async () => {
    await waiting();
    await waiting();
    const result = await opened(2);
    await act(() =>
      result.current.settleMissedPayments(result.current.missedPayments, true),
    );
    expect(await provider.getTransactions("home")).toHaveLength(2);
  });

  it("adds nothing for a transfer when one side was already posted", async () => {
    const pair = { category: "Transfer", transfer_id: "pair" };
    const out = await waiting({ ...pair, vendor: "Savings" });
    const back = await waiting({
      ...pair,
      account: "Savings",
      vendor: "Checking",
      amount: 950,
    });
    await opened(1);
    await provider.addTransaction({
      user_id: "home",
      account: "Savings",
      vendor: "Checking",
      category: "Transfer",
      amount: 950,
      currency: "EUR",
      date: "2026-12-26T12:00:00",
      recurrence_id: back.id,
    });
    await settleMissed(
      provider,
      "home",
      [{ scheduleId: out.id, day: "2026-12-26" }],
      true,
    );
    expect(await provider.getTransactions("home")).toHaveLength(1);
    for (const side of await provider.getScheduledTransactions("home"))
      expect(side.missed_dates).toEqual([]);
  });

  it("lists what was added in Change history, and undo asks again", async () => {
    const pair = { category: "Transfer", transfer_id: "pair" };
    await waiting({ ...pair, vendor: "Savings" });
    await waiting({
      ...pair,
      account: "Savings",
      vendor: "Checking",
      amount: 950,
    });
    const result = await opened(1);
    await act(() =>
      result.current.settleMissedPayments(result.current.missedPayments, true),
    );
    const [run] = await provider.listChangeRuns("home");
    expect(run).toMatchObject({ action: "missed_payments", undoable: true });
    expect(run.rows.map((row) => row.kind)).toEqual(["added", "added"]);

    expect(await undoRun(provider, run.id)).toEqual({ undone: 2, skipped: 0 });
    expect(await provider.getTransactions("home")).toHaveLength(0);
    const schedules = await provider.getScheduledTransactions("home");
    expect(schedules.map((side) => side.missed_dates)).toEqual([
      ["2026-12-26T12:00:00"],
      ["2026-12-26T12:00:00"],
    ]);
    expect(missedPayments(schedules, [], new Date(2026, 11, 28))).toHaveLength(
      1,
    );
  });

  it("writes nothing in Change history for a skip", async () => {
    await waiting();
    const result = await opened(1);
    await act(() =>
      result.current.settleMissedPayments(result.current.missedPayments, false),
    );
    expect(await provider.listChangeRuns("home")).toEqual([]);
  });

  it("takes back days missed only because the clock ran ahead", async () => {
    await waiting({ date: "2026-12-26T12:00:00", frequency: "1d" });
    vi.setSystemTime(new Date(2027, 0, 5, 9));
    const { unmount } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(async () => expect(await days()).toEqual(["2027-01-06"]));
    unmount();

    vi.setSystemTime(new Date(2026, 11, 28, 9));
    // The 26th and 27th really passed; the days after the 28th did not.
    const result = await opened(3);
    expect(result.current.missedPayments.map(({ day }) => day)).toEqual([
      "2026-12-28",
      "2026-12-27",
      "2026-12-26",
    ]);
    await waitFor(async () => expect(await days()).toEqual(["2026-12-29"]));
  });

  it("asks about a one-time payment too, which then has ended", async () => {
    await waiting({ frequency: "One-time" });
    await opened(1);
    const [saved] = await provider.getScheduledTransactions("home");
    expect(formatDateToYYYYMMDD(saved.end_date!)).toBe("2026-12-26");
  });

  it("does not ask about one that was typed in by hand", async () => {
    await waiting();
    await provider.addTransaction({
      user_id: "home",
      account: "Checking",
      vendor: "Harbour Rentals",
      category: "Housing",
      amount: -950,
      currency: "EUR",
      date: "2026-12-26T12:00:00",
    });
    const { result } = renderHook(() => useTransactions(), { wrapper });
    await waitFor(async () => expect(await days()).toEqual(["2027-03-26"]));
    await waitFor(() =>
      expect(result.current.transactions.length).toBeGreaterThan(0),
    );
    expect(result.current.missedPayments).toEqual([]);
  });

  const byHand = (fields: object = {}) =>
    provider.addTransaction({
      user_id: "home",
      account: "Checking",
      vendor: "Harbour Rentals",
      category: "Housing",
      amount: -950,
      currency: "EUR",
      date: "2026-12-26T12:00:00",
      ...fields,
    });

  it("still asks when an equal schedule posted its own payment that day", async () => {
    await waiting();
    const other = await waiting({ date: "2027-03-26T12:00:00" });
    await byHand({ recurrence_id: other.id, is_scheduled_origin: true });
    const result = await opened(1);
    await act(() =>
      result.current.settleMissedPayments(result.current.missedPayments, true),
    );
    expect(await provider.getTransactions("home")).toHaveLength(2);
    await waitFor(() => expect(result.current.missedPayments).toEqual([]));
  });

  it("lets one entry typed in by hand stand for one payment only", async () => {
    await waiting();
    await waiting();
    await byHand();
    const result = await opened(1);
    await act(() =>
      result.current.settleMissedPayments(result.current.missedPayments, true),
    );
    expect(await provider.getTransactions("home")).toHaveLength(2);
    await waitFor(() => expect(result.current.missedPayments).toEqual([]));
  });

  it("adds the right number when equal payments are answered one by one", async () => {
    const made = [await waiting(), await waiting()];
    await opened(2);
    await byHand();
    for (const { id } of made)
      await settleMissed(
        provider,
        "home",
        [{ scheduleId: id, day: "2026-12-26" }],
        true,
      );
    expect(await provider.getTransactions("home")).toHaveLength(2);
    for (const saved of await provider.getScheduledTransactions("home"))
      expect(saved.missed_dates).toEqual([]);
  });

  it.each(["Savings", "TRF TO SAV 0042"])(
    "knows a transfer that was recorded as %s, whatever the schedule calls it",
    async (vendor) => {
      const pair = { category: "Transfer", transfer_id: "pair" };
      const out = await waiting({ ...pair, vendor: "TRF TO SAV 0042" });
      await waiting({
        ...pair,
        account: "Savings",
        vendor: "TRF FROM CHK 0017",
        amount: 950,
      });
      await opened(1);
      await byHand({ vendor });
      const [schedules, entries] = await Promise.all([
        provider.getScheduledTransactions("home"),
        provider.getTransactions("home"),
      ]);
      expect(missedPayments(schedules, entries)).toEqual([]);
      await settleMissed(
        provider,
        "home",
        [{ scheduleId: out.id, day: "2026-12-26" }],
        true,
      );
      expect(await provider.getTransactions("home")).toHaveLength(1);
    },
  );

  it("goes back to the 31st after a short month", async () => {
    await waiting({ date: "2026-11-30T12:00:00", frequency: "1m" });
    await provider.updateScheduledTransaction({
      ...(await provider.getScheduledTransactions("home"))[0],
      repeat_on: "31",
    });
    await opened(1);
    expect(await days()).toEqual(["2026-12-31"]);
  });
});

it("never asks about days from before the schedule was made", () => {
  const made = {
    id: "s",
    user_id: "home",
    account: "Checking",
    vendor: "Gym",
    category: "Health",
    amount: -30,
    currency: "EUR",
    date: "2026-09-05T12:00:00",
    frequency: "1m",
    created_at: "2026-11-20T09:00:00.000Z",
    ignored_dates: [],
  };
  const now = new Date(2026, 11, 28, 9);
  expect(catchUp(made, now).missed_dates).toEqual(["2026-12-05T12:00:00"]);
  const skipped = { ...made, ignored_dates: ["2026-12-05T12:00:00"] };
  expect(catchUp(skipped, now)).not.toHaveProperty("missed_dates");
});

it("does not offer again what was answered while the clock ran ahead", () => {
  const schedule = {
    id: "s",
    user_id: "home",
    account: "Checking",
    vendor: "Backups",
    category: "Software",
    amount: -1.5,
    currency: "EUR",
    date: "2027-01-05T12:00:00",
    frequency: "1d",
    created_at: "2026-11-20T09:00:00.000Z",
    // The 3rd was answered already.
    missed_dates: [
      "2026-12-30T12:00:00",
      "2027-01-02T12:00:00",
      "2027-01-04T12:00:00",
    ],
  };
  const now = new Date(2026, 11, 31, 9);
  expect(missedPayments([schedule], [], now)).toHaveLength(1);
  expect(clockWentBack(schedule, now)).toEqual({
    date: "2027-01-02T12:00:00",
    missed_dates: ["2026-12-30T12:00:00"],
    ignored_dates: ["2027-01-03T12:00:00"],
  });
  expect(clockWentBack(schedule, new Date(2027, 0, 5))).toBeNull();
});
