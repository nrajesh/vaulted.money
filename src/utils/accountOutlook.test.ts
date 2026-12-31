import { describe, expect, it } from "vitest";
import type { ScheduledTransaction, Transaction } from "@/types/dataProvider";
import {
  accountLimit,
  accountOutlooks,
  paymentOutlooks,
  upcomingEntries,
  type LimitedAccount,
} from "./accountOutlook";

const now = new Date(2026, 11, 29, 9);
const account = (over: Partial<LimitedAccount> = {}): LimitedAccount => ({
  id: "a",
  name: "Joint",
  type: "Checking",
  running_balance: 1240,
  ...over,
});
const entry = (id: string, day: string, amount: number, name = "Joint") =>
  ({
    id,
    date: `${day}T12:00:00`,
    amount,
    account: name,
    vendor: id,
  }) as Transaction;
const outlook = (over: Partial<LimitedAccount>, ...entries: Transaction[]) =>
  accountOutlooks([account(over)], entries, now).get("a")!;

describe("accountLimit", () => {
  it.each([
    ["nothing set", {}, 0],
    ["its own limit", { min_balance: 250 }, 250],
    [
      "a limit of zero on a card",
      { type: "Credit Card", credit_limit: 900, min_balance: 0 },
      0,
    ],
    ["a credit card", { type: "Credit Card", credit_limit: 3000 }, -3000],
    ["a card without a credit limit", { type: "Credit Card" }, null],
    ["a loan", { type: "Other", starting_balance: -9000 }, null],
    [
      "a loan with a limit",
      { type: "Other", starting_balance: -9000, min_balance: -9500 },
      -9500,
    ],
    ["a closed account", { closed: true, min_balance: 5 }, null],
  ])("%s", (_, over, limit) => {
    expect(accountLimit(account(over))).toBe(limit);
  });
});

describe("upcomingEntries", () => {
  it("counts a scheduled payment once when it is already recorded ahead", () => {
    const rent = {
      id: "s1",
      date: "2026-12-31T12:00:00",
      frequency: "Monthly",
      account: "Joint",
      vendor: "Rent",
      category: "Home",
      amount: -700,
      currency: "EUR",
    } as ScheduledTransaction;
    const recorded = {
      ...entry("t1", "2026-12-31", -700),
      vendor: "rent ",
    };
    expect(upcomingEntries([], [rent], now, 7)).toHaveLength(1);
    expect(
      upcomingEntries([recorded], [rent], now, 7).map(({ id }) => id),
    ).toEqual(["t1"]);
  });

  it("keeps the same payment from another account, and one a fils apart", () => {
    const schedule = (id: string, over: Partial<ScheduledTransaction>) =>
      ({
        id,
        date: "2026-12-31T12:00:00",
        frequency: "Monthly",
        account: "Joint",
        vendor: "Phone",
        amount: -1.234,
        currency: "KWD",
        ...over,
      }) as ScheduledTransaction;
    const recorded = {
      ...entry("t1", "2026-12-31", -1.234),
      vendor: "Phone",
      currency: "KWD",
    };
    const upcoming = upcomingEntries(
      [recorded],
      [
        schedule("same", {}),
        schedule("other-account", { account: "Mine" }),
        schedule("other-amount", { amount: -1.231 }),
      ],
      now,
      7,
    );
    expect(upcoming.map((each) => each.recurrence_id ?? each.id)).toEqual([
      "t1",
      "other-account",
      "other-amount",
    ]);
  });
});

describe("accountOutlooks", () => {
  it("names the next payment and warns about the first day below the limit", () => {
    expect(
      outlook(
        {},
        entry("Rent", "2027-01-01", -1280),
        entry("Internet", "2026-12-31", -45.9),
        entry("Salary", "2026-12-30", 10),
      ),
    ).toEqual({
      next: { vendor: "Internet", days: 2, amount: 45.9 },
      level: "red",
      limit: 0,
      balance: -75.9,
      day: "2027-01-01",
    });
  });

  it("keeps the third decimal of a currency that has one", () => {
    const dinar = { currency: "KWD", running_balance: 10, min_balance: 5 };
    // 4.996 is under the limit; rounded to two decimals it would be 5.
    expect(outlook(dinar, entry("Rent", "2026-12-31", -5.004))).toMatchObject({
      level: "red",
      balance: 4.996,
    });
  });

  it("does not warn when the money arrives the same day, in either order", () => {
    const rent = entry("Rent", "2027-01-01", -1280);
    const salary = entry("Salary", "2027-01-01", 3000);
    expect(outlook({}, rent, salary).level).toBeNull();
    expect(outlook({}, salary, rent).level).toBeNull();
  });

  it("is amber when little is left above the limit", () => {
    expect(
      outlook(
        { running_balance: 310, min_balance: 250 },
        entry("Water", "2027-01-03", -48),
      ),
    ).toMatchObject({ level: "amber", balance: 262, day: "2027-01-03" });
  });

  it("does not take a trace left by adding decimals for a balance below 0", () => {
    // 0.3 - 0.1 - 0.2 is a hair under zero.
    expect(outlook({ running_balance: 0.3 - 0.1 - 0.2 }).level).toBeNull();
  });

  it("is about today when the account is already below", () => {
    expect(outlook({ running_balance: -5 })).toMatchObject({
      level: "red",
      balance: -5,
      day: null,
      next: null,
    });
  });

  it("leaves an empty account and a loan alone", () => {
    expect(outlook({ running_balance: 0 }).level).toBeNull();
    expect(
      outlook({ type: "Other", starting_balance: -900, running_balance: -900 })
        .level,
    ).toBeNull();
  });
});

describe("paymentOutlooks", () => {
  it("marks payments, never income, and only close or uncovered ones", () => {
    const result = paymentOutlooks(
      [account(), account({ id: "c", name: "Card", type: "Credit Card" })],
      [
        entry("Internet", "2026-12-31", -45.9),
        entry("Rent", "2027-01-08", -1280),
        entry("Refund", "2026-12-30", 5),
        entry("Gym", "2027-01-09", -29, "Card"),
      ],
      now,
    );
    expect(result.get("Internet")).toMatchObject({ level: "amber", days: 2 });
    expect(result.get("Rent")).toMatchObject({
      level: "red",
      days: 10,
      balance: -80.9,
      limit: 0,
    });
    expect(result.get("Refund")?.level).toBeNull();
    expect(result.get("Gym")?.level).toBeNull();
  });
});

describe("upcomingEntries", () => {
  const schedule = (frequency: string, day: string) =>
    ({
      id: frequency,
      date: `${day}T12:00:00`,
      frequency,
      amount: -10,
      account: "Joint",
      vendor: frequency,
    }) as ScheduledTransaction;

  it("takes what is dated after today, and a one-time payment once", () => {
    const entries = upcomingEntries(
      [
        entry("today", "2026-12-29", -1),
        entry("tomorrow", "2026-12-30", -1),
        entry("too far", "2027-03-01", -1),
      ],
      [schedule("Weekly", "2027-01-02"), schedule("One-time", "2026-12-31")],
      now,
      31,
    );
    expect(entries.map(({ vendor }) => vendor).sort()).toEqual([
      "One-time",
      "Weekly",
      "Weekly",
      "Weekly",
      "Weekly",
      "tomorrow",
    ]);
  });
});
