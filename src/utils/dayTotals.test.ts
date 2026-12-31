import { expect, it } from "vitest";
import { dayTotals } from "./dayTotals";

const row = (
  day: string,
  amount: number,
  currency = "EUR",
  category = "Food",
) => ({
  date: `${day}T12:00:00`,
  amount,
  currency,
  category,
  account: "A",
});
const totals = (...rows: ReturnType<typeof row>[]) =>
  dayTotals(
    rows,
    (t) => t.currency,
    (amount, from) => (from === "USD" ? amount / 2 : amount),
    "EUR",
  );

it("adds up each day without transfers", () => {
  const result = totals(
    row("2026-12-29", -36.48),
    row("2026-12-29", -6.07),
    row("2026-12-29", -200, "EUR", "Transfer"),
    row("2026-12-28", -200, "EUR", "Transfer"),
  );
  expect([...result]).toEqual([
    ["2026-12-29", { amount: -42.55, currency: "EUR" }],
  ]);
});

it("keeps a day's own currency and converts a mixed day", () => {
  const result = totals(
    row("2026-12-29", -10, "USD"),
    row("2026-12-28", -10, "USD"),
    row("2026-12-28", -1),
  );
  expect(result.get("2026-12-29")).toEqual({ amount: -10, currency: "USD" });
  expect(result.get("2026-12-28")).toEqual({ amount: -6, currency: "EUR" });
});

it("never gives minus zero", () => {
  expect(
    Object.is(
      totals(row("2026-12-29", 0.1), row("2026-12-29", -0.1)).get("2026-12-29")!
        .amount,
      0,
    ),
  ).toBe(true);
});

it("keeps the decimals the currency has", () => {
  const result = totals(
    row("2026-12-29", -1.234, "KWD"),
    row("2026-12-29", -2.002, "KWD"),
    row("2026-12-28", -10.4, "JPY"),
  );
  expect(result.get("2026-12-29")?.amount).toBe(-3.236);
  expect(result.get("2026-12-28")?.amount).toBe(-10);
});
