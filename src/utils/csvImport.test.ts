import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { csvTransactions, writeCsvImport } from "./csvImport";
import type { ImportConfig, ParsedTransaction } from "./csvUtils";

const provider = new LocalDataProvider();

const row = (over: Partial<ParsedTransaction> = {}): ParsedTransaction => ({
  date: "2026-03-01T12:00:00.000Z",
  account: "Checking",
  vendor: "New shop",
  category: "Food",
  sub_category: "Bread",
  amount: -5,
  currency: "EUR",
  remarks: "",
  transfer_id: null,
  is_scheduled_origin: false,
  recurrence_frequency: null,
  recurrence_end_date: null,
  ...over,
});

const seed = async (ledgerId: string) => {
  await provider.addTransaction({
    user_id: ledgerId,
    date: "2026-01-01",
    amount: -1,
    currency: "EUR",
    account: "Checking",
    vendor: "Old shop",
    category: "Old",
  });
  await provider.addScheduledTransaction({
    user_id: ledgerId,
    date: "2026-12-15",
    amount: -1,
    currency: "EUR",
    account: "Checking",
    vendor: "Old shop",
    category: "Old",
    frequency: "Monthly",
  });
  await provider.addBudget({
    user_id: ledgerId,
    category_id: "",
    category_name: "Old shop",
    budget_scope: "vendor",
    budget_scope_name: "Old shop",
    target_amount: 10,
    currency: "EUR",
    start_date: "2026-01-01",
    end_date: null,
    frequency: "Monthly",
  });
};

const vendorsOf = async (ledgerId: string) =>
  (await provider.getTransactions(ledgerId)).map((t) => t.vendor).sort();

describe("writeCsvImport", () => {
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    await seed("a");
    await seed("b");
  });

  it("adds to the ledger and creates its payees and categories", async () => {
    const result = await writeCsvImport(provider, "a", [row()], {
      mode: "append",
      removeUnused: false,
    });

    expect(result).toEqual({ imported: 1, tidied: null });
    expect(await vendorsOf("a")).toEqual(["New shop", "Old shop"]);
    expect(await provider.getVendorByName("New shop", "a")).toBeDefined();
    expect((await provider.getSubCategories("a")).map((s) => s.name)).toContain(
      "Bread",
    );
  });

  it("replace swaps transactions only, in that ledger only", async () => {
    await writeCsvImport(provider, "a", [row()], {
      mode: "replace",
      removeUnused: false,
    });

    expect(await vendorsOf("a")).toEqual(["New shop"]);
    expect(await provider.getScheduledTransactions("a")).toHaveLength(1);
    expect(await provider.getBudgetsWithSpending("a")).toHaveLength(1);
    expect(await provider.getVendorByName("Old shop", "a")).toBeDefined();
    expect(await vendorsOf("b")).toEqual(["Old shop"]);
  });

  it("deletes nothing when there is nothing to replace with", async () => {
    await expect(
      writeCsvImport(provider, "a", [], {
        mode: "replace",
        removeUnused: true,
      }),
    ).rejects.toThrow("No valid transactions");
    expect(await vendorsOf("a")).toEqual(["Old shop"]);
  });

  it("tidies only when asked", async () => {
    const result = await writeCsvImport(provider, "a", [row()], {
      mode: "replace",
      removeUnused: true,
    });

    expect(result.tidied?.vendors).toEqual(["Old shop"]);
    expect(result.tidied?.schedules_ended).toBe(1);
    expect(await provider.getVendorByName("Old shop", "a")).toBeUndefined();
  });
});

describe("a tidy-up that fails", () => {
  it("does not turn a finished import into a failure", async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    const failure = vi
      .spyOn(provider, "removeUnusedEntities")
      .mockRejectedValue(new Error("locked"));

    const result = await writeCsvImport(provider, "a", [row()], {
      mode: "append",
      removeUnused: true,
    });

    expect(result).toEqual({ imported: 1, tidied: null, tidyFailed: true });
    expect(await vendorsOf("a")).toEqual(["New shop"]);
    failure.mockRestore();
  });
});

describe("csvTransactions", () => {
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
    vi.restoreAllMocks();
  });

  it("gives a row without a currency its account's, else the ledger's", async () => {
    await provider.ensurePayeeExists("Dollars", true, "a", {
      currency: "USD",
    });
    const config: ImportConfig = {
      delimiter: ",",
      dateFormat: "auto",
      decimalSeparator: ".",
      importMode: "append",
      expenseSign: "negative",
    };

    const parsed = await csvTransactions(
      provider,
      "a",
      [
        { Date: "2026-01-02", Account: "Dollars", Amount: "-1" },
        { Date: "2026-01-02", Account: "Fresh", Amount: "-1" },
        { Date: "2026-01-02", Account: "Fresh", Amount: "-1", Currency: "GBP" },
      ],
      config,
      "EUR",
    );

    expect(parsed.map((t) => t.currency)).toEqual(["USD", "EUR", "GBP"]);
  });
});
