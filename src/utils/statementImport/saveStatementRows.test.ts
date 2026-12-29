import { describe, expect, it, vi } from "vitest";
import type { DataProvider } from "@/types/dataProvider";
import { alreadyInAccount, saveStatementRows } from "./saveStatementRows";

vi.mock("@/utils/changeHistory", () => ({
  recordChanges: async (_dp: unknown, _meta: unknown, run: () => unknown) => ({
    result: await run(),
    runId: "run-1",
  }),
}));

describe("saveStatementRows", () => {
  it("creates a new account, payees, categories and sub-categories first", async () => {
    const calls: string[] = [];
    const provider = {
      ensurePayeeExists: vi.fn(async (name: string, isAccount: boolean) => {
        calls.push(`${isAccount ? "account" : "payee"}:${name}`);
        return name;
      }),
      ensureCategoryExists: vi.fn(async (name: string) => {
        calls.push(`category:${name}`);
        return `id-${name}`;
      }),
      ensureSubCategoryExists: vi.fn(async (name: string, id: string) => {
        calls.push(`sub:${id}/${name}`);
        return name;
      }),
      addMultipleTransactions: vi.fn(async (rows: object[]) => {
        calls.push("add");
        return rows.map((row, i) => ({ ...row, id: `t${i}` }));
      }),
    } as unknown as DataProvider;

    const { added } = await saveStatementRows(
      provider,
      "l1",
      [
        {
          date: "2026-03-04T12:00:00.000Z",
          vendor: "Salary Example Ltd",
          amount: 1000,
          category: "Income",
          sub_category: "Pay",
        },
        {
          date: "2026-03-05T12:00:00.000Z",
          vendor: "Green Grocer",
          amount: -42.5,
          category: "Groceries",
        },
        { date: "2026-03-06T12:00:00.000Z", vendor: "Bus", amount: -3 },
      ],
      { account: "Wise", currency: "EUR", category: "Uncategorized" },
    );

    // Every name exists before the bulk add, which creates none itself.
    expect(calls.at(-1)).toBe("add");
    expect(calls).toEqual(
      expect.arrayContaining([
        "account:Wise",
        "category:Income",
        "sub:id-Income/Pay",
        "category:Groceries",
        "category:Uncategorized",
      ]),
    );
    expect(added.map((row) => [row.account, row.category])).toEqual([
      ["Wise", "Income"],
      ["Wise", "Groceries"],
      ["Wise", "Uncategorized"],
    ]);
    expect(added[0].sub_category).toBe("Pay");
  });
});

it("finds rows already there by the decimals of the account's currency", () => {
  const stored = (amount: number, currency: string) => [
    { account: "Main", date: "2026-12-29", amount, currency },
  ];
  const rows = (...amounts: number[]) =>
    amounts.map((amount, index) => ({ index, date: "2026-12-29", amount }));
  expect(
    alreadyInAccount(rows(-1.231, -1.234), stored(-1.234, "KWD"), "Main"),
  ).toEqual(new Set([1]));
  expect(alreadyInAccount(rows(-3.33), stored(-3.3333, "EUR"), "Main")).toEqual(
    new Set([0]),
  );
});
