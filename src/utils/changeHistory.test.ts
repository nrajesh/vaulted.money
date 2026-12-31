import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import type { Transaction } from "@/types/dataProvider";
import { recordChanges, recordOutcome, undoRun } from "./changeHistory";

const dp = new LocalDataProvider();
const LEDGER = "l1";
const meta = { ledgerId: LEDGER, action: "categorize" as const };

const add = (overrides: Partial<Transaction> = {}) =>
  dp.addTransaction({
    user_id: LEDGER,
    date: "2026-01-15",
    amount: -10,
    currency: "EUR",
    account: "Checking",
    vendor: "Bakery",
    category: "Uncategorized",
    ...overrides,
  });
const get = (id: string) => dp.getTransactionById(id);
const categorize = (t: Transaction) =>
  dp.updateTransaction({ ...t, category: "Food", sub_category: "Bread" });
const theRun = async () => (await dp.listChangeRuns(LEDGER))[0];

beforeEach(async () => {
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
});

describe("recordChanges", () => {
  it("records changed, added and removed rows", async () => {
    const a = await add();
    const b = await add();
    const { runId } = await recordChanges(
      dp,
      { ...meta, sources: { [a.id]: "ai" } },
      async () => {
        await categorize(a);
        await dp.deleteTransaction(b.id);
        await add({ vendor: "New" });
      },
    );
    const run = (await dp.getChangeRun(runId!))!;
    expect(run.outcome).toBe("changed");
    expect(run.removed_count).toBe(1);
    expect(run.rows.map((r) => r.kind).sort()).toEqual([
      "added",
      "changed",
      "removed",
    ]);
    const changed = run.rows.find((r) => r.kind === "changed")!;
    expect(changed.source).toBe("ai");
    expect(changed.before!.category).toBe("Uncategorized");
    expect(changed.after).toMatchObject({
      category: "Food",
      sub_category: "Bread",
    });
  });

  it("saves no_changes when nothing differs", async () => {
    await add();
    await recordChanges(dp, meta, async () => {});
    expect((await theRun()).outcome).toBe("no_changes");
  });

  it("saves what was done when the action fails, and rethrows", async () => {
    const a = await add();
    await expect(
      recordChanges(dp, meta, async () => {
        await categorize(a);
        throw new Error("disk full");
      }),
    ).rejects.toThrow("disk full");
    expect(await theRun()).toMatchObject({
      outcome: "failed",
      error: "disk full",
    });
    expect((await theRun()).rows).toHaveLength(1);
  });

  it("never fails the action when the history cannot be saved", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const spy = vi
      .spyOn(dp, "saveChangeRun")
      .mockRejectedValueOnce(new Error("quota"));
    await expect(recordChanges(dp, meta, async () => 7)).resolves.toEqual({
      result: 7,
      runId: null,
    });
    spy.mockRestore();
  });

  it("only counts removals for a replacing import", async () => {
    await add();
    await recordChanges(
      dp,
      { ...meta, action: "csv_import", countRemovalsOnly: true },
      () => dp.replaceTransactions(LEDGER, []),
    );
    expect(await theRun()).toMatchObject({
      outcome: "changed",
      removed_count: 1,
      rows: [],
      undoable: false,
    });
  });

  it("records an outcome without rows", async () => {
    await recordOutcome(dp, meta, "cancelled");
    expect(await theRun()).toMatchObject({ outcome: "cancelled", rows: [] });
  });
});

describe("undoRun", () => {
  const run = async (action: () => Promise<unknown>) =>
    (await recordChanges(dp, meta, action)).runId!;

  it("restores the earlier category, once", async () => {
    const a = await add();
    const id = await run(() => categorize(a));
    expect(await undoRun(dp, id)).toEqual({ undone: 1, skipped: 0 });
    expect((await get(a.id))!.category).toBe("Uncategorized");
    expect((await get(a.id))!.sub_category || "").toBe("");
    expect(await undoRun(dp, id)).toEqual({ undone: 0, skipped: 0 });
  });

  it("changes nothing when it fails halfway, so it can be tried again", async () => {
    const a = await add();
    const b = await add();
    const id = await run(async () => {
      await categorize(a);
      await categorize(b);
    });
    const update = dp.updateTransaction.bind(dp);
    const failing = vi
      .spyOn(dp, "updateTransaction")
      .mockImplementationOnce(update)
      .mockRejectedValueOnce(new Error("disk full"));
    await expect(undoRun(dp, id)).rejects.toThrow("disk full");
    failing.mockRestore();
    expect((await get(a.id))!.category).toBe("Food");
    expect((await get(b.id))!.category).toBe("Food");
    expect(await undoRun(dp, id)).toEqual({ undone: 2, skipped: 0 });
  });

  it("skips a row edited since the run", async () => {
    const a = await add();
    const id = await run(() => categorize(a));
    await dp.updateTransaction({ ...(await get(a.id))!, category: "Gifts" });
    expect(await undoRun(dp, id)).toEqual({ undone: 0, skipped: 1 });
    expect((await get(a.id))!.category).toBe("Gifts");
  });

  it("unlinks both legs even when one is asked for", async () => {
    const a = await add({ amount: -5 });
    const b = await add({ amount: 5, account: "Savings" });
    const id = await run(() => dp.linkTransactionsAsTransfer(a.id, b.id));
    expect(await undoRun(dp, id, [a.id])).toEqual({ undone: 2, skipped: 0 });
    for (const t of [await get(a.id), await get(b.id)]) {
      expect(t!.transfer_id).toBeFalsy();
      expect(t!.category).toBe("Uncategorized");
    }
  });

  it("puts a removed transaction back with the same id", async () => {
    const a = await add();
    const id = await run(() => dp.deleteTransaction(a.id));
    expect(await undoRun(dp, id)).toEqual({ undone: 1, skipped: 0 });
    expect(await get(a.id)).toMatchObject({ id: a.id, amount: -10 });
  });

  it("does not put back a transaction whose account is gone", async () => {
    const a = await add();
    const id = await run(() => dp.deleteTransaction(a.id));
    const account = (await dp.getVendorByName("Checking", LEDGER))!;
    await dp.deletePayee(account.id);
    expect(await undoRun(dp, id)).toEqual({ undone: 0, skipped: 1 });
    expect(await dp.getVendorByName("Checking", LEDGER)).toBeFalsy();
  });

  it("removes the transactions an import added", async () => {
    let added = "";
    const id = await run(async () => {
      added = (await add()).id;
    });
    expect(await undoRun(dp, id)).toEqual({ undone: 1, skipped: 0 });
    expect(await get(added)).toBeUndefined();
  });
});

describe("what a run counts as its own", () => {
  it("ignores writes by others while it runs", async () => {
    const mine = await add();
    const other = await add();
    const { runId } = await recordChanges(
      dp,
      { ...meta, ids: [mine.id], kinds: ["changed"] },
      async () => {
        await categorize(mine);
        await dp.deleteTransaction(other.id);
        await add({ vendor: "Synced in" });
      },
    );
    const run = (await dp.getChangeRun(runId!))!;
    expect(run.rows.map((r) => r.transaction_id)).toEqual([mine.id]);
    expect(run.removed_count).toBe(0);
  });

  it("counts only transfer-link changes to existing rows of an import", async () => {
    const edited = await add();
    const { runId } = await recordChanges(
      dp,
      { ...meta, action: "csv_import" },
      async () => {
        await categorize(edited);
        await add({ vendor: "Imported" });
      },
    );
    const run = (await dp.getChangeRun(runId!))!;
    expect(run.rows.map((r) => r.kind)).toEqual(["added"]);
  });
});

describe("undoing transfers", () => {
  const leg = (amount: number, account: string) =>
    add({ amount, account, transfer_id: "split-1", category: "Transfer" });
  const run = async (action: () => Promise<unknown>) =>
    (await recordChanges(dp, meta, action)).runId!;

  it("removes both imported legs even when one is asked for", async () => {
    let first = "";
    const id = await run(async () => {
      first = (await leg(-5, "Checking")).id;
      await leg(5, "Savings");
    });
    expect(await undoRun(dp, id, [first])).toEqual({ undone: 2, skipped: 0 });
    expect(await dp.getTransactions(LEDGER)).toEqual([]);
  });

  it("restores both deleted legs even when one is asked for", async () => {
    const a = await leg(-5, "Checking");
    const b = await leg(5, "Savings");
    const id = await run(() => dp.deleteMultipleTransactions([a.id, b.id]));
    expect(await undoRun(dp, id, [a.id])).toEqual({ undone: 2, skipped: 0 });
    expect(await dp.getTransactions(LEDGER)).toHaveLength(2);
  });

  it("keeps an added leg whose partner is outside the run", async () => {
    const old = await add({ amount: 5, account: "Savings" });
    let added = "";
    const id = (
      await recordChanges(
        dp,
        { ...meta, ids: undefined, kinds: ["added"] },
        async () => {
          added = (await add({ amount: -5 })).id;
          await dp.linkTransactionsAsTransfer(added, old.id);
        },
      )
    ).runId!;
    expect(await undoRun(dp, id)).toEqual({ undone: 0, skipped: 1 });
    expect(await get(added)).toBeDefined();
  });

  it("keeps an imported row whose notes were edited since", async () => {
    let added = "";
    const id = await run(async () => {
      added = (await add()).id;
    });
    await dp.updateTransaction({ ...(await get(added))!, remarks: "mine" });
    expect(await undoRun(dp, id)).toEqual({ undone: 0, skipped: 1 });
  });
});
