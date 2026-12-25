import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Dexie from "dexie";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { formatDateToYYYYMMDD, toStoredDate } from "@/lib/utils";

const zone = process.env.TZ;

describe("the day of a transaction while travelling", () => {
  const provider = new LocalDataProvider();
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
  });
  afterEach(() => {
    process.env.TZ = zone;
  });

  const row = (date: string) => ({
    user_id: "l1",
    date,
    account: "Cash",
    vendor: "Cafe",
    category: "Food",
    amount: -3,
    currency: "EUR",
  });
  const dayOf = async (id: string) =>
    formatDateToYYYYMMDD((await provider.getTransactionById(id))!.date);

  it.each([
    ["Pacific/Auckland", "America/Los_Angeles"],
    ["America/Los_Angeles", "Pacific/Auckland"],
  ])("stays the same from %s to %s", async (from, to) => {
    process.env.TZ = from;
    const saved = await provider.addTransaction(
      row(toStoredDate("2026-01-15")),
    );
    process.env.TZ = to;
    expect(await dayOf(saved.id)).toBe("2026-01-15");
    // Saving it again, or editing something else, keeps the day too.
    const read = (await provider.getTransactionById(saved.id))!;
    await provider.updateTransaction({ ...read, amount: -4 });
    await db.transactions.update(saved.id, { remarks: "coffee" });
    expect(await dayOf(saved.id)).toBe("2026-01-15");
    process.env.TZ = from;
    expect(await dayOf(saved.id)).toBe("2026-01-15");
  });

  it("follows a changed date, and hides the stored day from readers", async () => {
    const saved = await provider.addTransaction(
      row(toStoredDate("2026-01-15")),
    );
    const read = (await provider.getTransactionById(saved.id))!;
    expect(read).not.toHaveProperty("day");
    await provider.updateTransaction({
      ...read,
      date: toStoredDate("2026-02-02"),
    });
    expect(await dayOf(saved.id)).toBe("2026-02-02");
  });

  it("leaves the time alone while the day is right", async () => {
    const early = new Date(2026, 0, 15, 8, 30).toISOString();
    const saved = await provider.addTransaction(row(early));
    expect((await provider.getTransactionById(saved.id))!.date).toBe(early);
  });

  it("leaves a plain day as it was given", async () => {
    const saved = await provider.addTransaction(row("2026-01-15"));
    expect((await provider.getTransactionById(saved.id))!.date).toBe(
      "2026-01-15",
    );
  });

  it("gives rows saved by an older version the day they show today", async () => {
    await db.delete();
    const old = new Dexie("FinanceTrackerDB");
    old.version(13).stores({
      transactions: "id, user_id, date",
      scheduled_transactions: "id, user_id, date",
    });
    await old.table("transactions").bulkAdd([
      { ...row(toStoredDate("2026-01-15")), id: "noon" },
      { ...row("2026-01-20T00:00:00.000Z"), id: "midnight" },
    ]);
    old.close();

    await db.open();

    expect(await dayOf("noon")).toBe("2026-01-15");
    expect(await dayOf("midnight")).toBe("2026-01-20");
  });
});
