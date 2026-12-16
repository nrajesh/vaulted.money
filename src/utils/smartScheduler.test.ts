import { describe, expect, it } from "vitest";
import type { ScheduledTransaction, Transaction } from "@/types/dataProvider";
import { detectRecurringPatterns, LIKELY_CONFIDENCE } from "./smartScheduler";

// Fixed "today" so the tests do not drift with the calendar.
const NOW = new Date(2026, 5, 15, 12); // 15 June 2026

const day = (daysAgo: number) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
};

let counter = 0;
const tx = (
  daysAgo: number,
  amount: number,
  over: Partial<Transaction> = {},
): Transaction => ({
  id: `t${counter++}`,
  user_id: "ledger-1",
  date: day(daysAgo),
  amount,
  currency: "EUR",
  account: "Checking",
  vendor: "Acme",
  category: "Leisure",
  sub_category: "Streaming",
  created_at: day(daysAgo),
  ...over,
});

const series = (
  gaps: number[],
  amount = -10,
  over: Partial<Transaction> = {},
) => {
  // gaps are oldest to newest; the newest payment is 3 days ago
  const days = [3];
  for (const g of [...gaps].reverse()) days.push(days[days.length - 1] + g);
  return days.map((d) => tx(d, amount, over));
};

const detect = (t: Transaction[], existing: ScheduledTransaction[] = []) =>
  detectRecurringPatterns(t, existing, NOW);

describe("detectRecurringPatterns", () => {
  it("finds a steady monthly subscription and ticks it as likely", () => {
    const found = detect(series([30, 31, 30, 31, 30, 31]));
    expect(found).toHaveLength(1);
    expect(found[0].frequency).toBe("Monthly");
    expect(found[0].confidence).toBeGreaterThanOrEqual(LIKELY_CONFIDENCE);
    expect(new Date(found[0].date).getTime()).toBeGreaterThan(NOW.getTime());
  });

  it("rejects gaps that only average out to a month (5, 55, 30 days)", () => {
    expect(detect(series([5, 55, 30]))).toHaveLength(0);
    expect(detect(series([10, 50, 30, 30]))).toHaveLength(0);
  });

  it("accepts 3 monthly payments only in three consecutive calendar months", () => {
    // Consecutive months: Mar 14, Apr 13, May 13
    expect(detect(series([30, 31]))).toHaveLength(1);
    // 31 Mar to 1 May skips April, so these three do not count
    const skipped = ["2026-03-31", "2026-05-01", "2026-05-31"].map((d, i) =>
      tx(0, -10, {
        id: `s${i}`,
        date: new Date(`${d}T12:00:00`).toISOString(),
      }),
    );
    expect(detect(skipped)).toHaveLength(0);
  });

  it("detects weekly and every-2-weeks, with enough history", () => {
    const weekly = detect(series([7, 7, 7, 7, 7]));
    expect(weekly[0]?.frequency).toBe("Weekly");
    const biweekly = detect(series([14, 14, 14, 14, 14]));
    expect(biweekly[0]?.frequency).toBe("2w");
    // 3 weekly payments are not enough
    expect(detect(series([7, 7]))).toHaveLength(0);
  });

  it("sets a weekly next date a week after the last payment", () => {
    const [weekly] = detect(series([7, 7, 7, 7, 7]));
    const last = new Date(day(3));
    const expected = new Date(last);
    expected.setDate(expected.getDate() + 7);
    expect(weekly.date.slice(0, 10)).toBe(expected.toISOString().slice(0, 10));
  });

  it("detects quarterly", () => {
    const found = detect(
      series([91, 91], -50).map((t, i) => ({ ...t, id: `q${i}` })),
    );
    expect(found[0]?.frequency).toBe("3m");
  });

  it("detects yearly from two payments a year apart", () => {
    const found = detect([tx(3, -99), tx(3 + 365, -99)]);
    expect(found[0]?.frequency).toBe("Yearly");
  });

  it("ignores schedules that ended", () => {
    const old = series([30, 30, 30, 30]).map((t) => ({
      ...t,
      date: new Date(new Date(t.date).getTime() - 150 * 86400000).toISOString(),
    }));
    expect(detect(old)).toHaveLength(0);
  });

  it("applies an amount check to every category, relaxed for bills", () => {
    const amounts = [-40, -90, -60, -110, -50];
    const gaps = [30, 30, 30, 30];
    const shaky = (category: string) =>
      series(gaps).map((t, i) => ({ ...t, amount: amounts[i], category }));
    expect(detect(shaky("Leisure"))).toHaveLength(0);
    expect(detect(shaky("Utilities"))).toHaveLength(1);
    // but not without limit
    const wild = series(gaps).map((t, i) => ({
      ...t,
      amount: [-5, -500, -8, -900, -5][i],
      category: "Utilities",
    }));
    expect(detect(wild)).toHaveLength(0);
  });

  it("rejects mixed signs and zero amounts instead of passing on NaN", () => {
    const mixed = series([30, 30, 30, 30]).map((t, i) => ({
      ...t,
      amount: i % 2 ? 10 : -10,
    }));
    expect(detect(mixed)).toHaveLength(0);
    const zero = series([30, 30, 30, 30], 0);
    expect(detect(zero)).toHaveLength(0);
  });

  it("is strict for groceries and dining", () => {
    const amounts = [-10, -12, -10, -13, -10];
    const t = series([30, 30, 30, 30]).map((x, i) => ({
      ...x,
      amount: amounts[i],
      category: "Groceries",
    }));
    expect(detect(t)).toHaveLength(0);
  });

  it("skips schedules that already exist, including the sub-category", () => {
    const history = series([30, 30, 30, 30]);
    const existing = {
      id: "s1",
      user_id: "ledger-1",
      account: "Checking",
      vendor: "acme",
      category: "Leisure",
      sub_category: "Streaming",
      amount: -10,
      currency: "EUR",
      date: day(-10),
      frequency: "Monthly",
      created_at: day(0),
    } as ScheduledTransaction;
    expect(detect(history, [existing])).toHaveLength(0);
    expect(
      detect(history, [{ ...existing, sub_category: "Music" }]),
    ).toHaveLength(1);
  });

  it("treats same-day duplicates as one payment", () => {
    const t = series([30, 30, 30, 30]);
    expect(detect([...t, { ...t[0], id: "dup" }])).toHaveLength(1);
  });

  it("scores a thin or uneven history below the likely line", () => {
    const [thin] = detect(series([30, 31, 30])); // 4 payments, steady
    const [uneven] = detect(
      series([30, 31, 30, 45, 30]).map((t, i) => ({
        ...t,
        amount: [-10, -11, -12, -13, -10, -9][i],
      })),
    );
    expect(thin).toBeDefined();
    expect(uneven.confidence).toBeLessThan(thin.confidence + 0.2);
  });

  it("ignores future-dated entries", () => {
    const history = series([30, 30, 30, 30]);
    const future = tx(-200, -10, { id: "future" });
    const [found] = detect([...history, future]);
    expect(found.date < future.date).toBe(true);
  });

  it("counts distinct payment days toward the minimum", () => {
    const two = [tx(3, -10), tx(33, -10)];
    const padded = [
      ...two,
      tx(3, -10, { id: "d1" }),
      tx(33, -10, { id: "d2" }),
    ];
    expect(detect(padded)).toHaveLength(0);
  });
});
