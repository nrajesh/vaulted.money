import { describe, expect, it } from "vitest";
import { findLikelyDuplicates } from "./likelyDuplicates";

const row = (over: Record<string, unknown> = {}) => ({
  date: new Date(2026, 10, 12, 12).toISOString(),
  account: "Checking",
  vendor: "Shop",
  amount: -10,
  ...over,
});

describe("findLikelyDuplicates", () => {
  it("matches the same day, account, payee and amount", () => {
    const incoming = [row(), row({ amount: -11 }), row({ account: "Other" })];
    expect(findLikelyDuplicates(incoming, [row()])).toEqual(new Set([0]));
  });

  it("ignores the time of day, spacing and case of names", () => {
    const stored = row({
      date: new Date(2026, 10, 12, 0).toISOString(),
      vendor: " shop ",
    });
    expect(findLikelyDuplicates([row()], [stored])).toEqual(new Set([0]));
  });

  it("only matches as many rows as are already stored", () => {
    expect(findLikelyDuplicates([row(), row()], [row()])).toEqual(new Set([0]));
  });

  it("finds nothing in an empty ledger", () => {
    expect(findLikelyDuplicates([row(), row()], []).size).toBe(0);
  });
});
