import { describe, expect, it } from "vitest";
import type { Transaction } from "@/types/dataProvider";
import { categoryDifferences } from "./safetyCompare";

const tx = (id: string, category: string, extra = {}) =>
  ({
    id,
    user_id: "l1",
    date: "2026-01-15",
    amount: -1,
    currency: "EUR",
    account: "Checking",
    vendor: "Bakery",
    category,
    ...extra,
  }) as Transaction;

const saved = (id: string, category: string, ledger_id = "l1") => ({
  ...tx(id, category),
  user_id: undefined,
  ledger_id,
});

describe("categoryDifferences", () => {
  it("lists only this ledger's transactions whose category differs", () => {
    const payload = JSON.stringify({
      appVersion: "1",
      data: {
        transactions: [
          saved("changed", "Uncategorized"),
          saved("same", "Food"),
          saved("sub", "Food"),
          saved("deleted", "Food"),
          saved("elsewhere", "Uncategorized", "l2"),
        ],
      },
    });
    const rows = categoryDifferences(
      payload,
      [
        tx("changed", "Food"),
        tx("same", "Food", { sub_category: null }),
        tx("sub", "Food", { sub_category: "Bread" }),
        tx("added", "Food"),
        tx("elsewhere", "Food", { user_id: "l2" }),
      ],
      "l1",
    );
    expect(rows.map((r) => r.transaction_id)).toEqual(["changed", "sub"]);
    expect(rows[0]).toMatchObject({
      kind: "changed",
      before: { category: "Uncategorized" },
      after: { category: "Food" },
    });
  });
});
