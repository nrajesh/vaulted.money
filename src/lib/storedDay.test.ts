import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { formatDateToYYYYMMDD, toStoredDate } from "@/lib/utils";

const zone = process.env.TZ;

describe("the day of a transaction", () => {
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
  const saved = async (id: string) =>
    (await provider.getTransactionById(id))!.date;

  it.each(["Pacific/Auckland", "America/Los_Angeles", "Asia/Kolkata"])(
    "is saved as plain text in %s",
    async (where) => {
      process.env.TZ = where;
      const { id } = await provider.addTransaction(
        row(toStoredDate("2026-01-15")),
      );
      expect(await saved(id)).toBe("2026-01-15T12:00:00");
      process.env.TZ = "Pacific/Kiritimati";
      expect(formatDateToYYYYMMDD(new Date(await saved(id)))).toBe(
        "2026-01-15",
      );
    },
  );

  it("turns a moment or a plain day into the day, on add and on change", async () => {
    process.env.TZ = "Pacific/Auckland";
    const { id } = await provider.addTransaction(
      row(new Date(2026, 0, 15, 8, 30).toISOString()),
    );
    expect(await saved(id)).toBe("2026-01-15T12:00:00");
    await db.transactions.update(id, { date: "2026-02-02" });
    expect(await saved(id)).toBe("2026-02-02T12:00:00");
  });

  it("converts rows saved by older versions", async () => {
    await db.delete();
    const old = new Dexie("FinanceTrackerDB");
    old.version(14).stores({
      transactions: "id, user_id, date",
      scheduled_transactions: "id, user_id, date",
    });
    await old.table("transactions").bulkAdd([
      { ...row(toStoredDate("2026-01-15")), id: "plain" },
      { ...row(new Date(2026, 0, 16, 12).toISOString()), id: "instant" },
      { ...row("2026-01-20T00:00:00.000Z"), id: "midnight" },
      {
        ...row("2026-01-01T00:00:00.000Z"),
        id: "test-build",
        day: "2026-01-25",
      },
    ]);
    old.close();

    await db.open();

    expect(await saved("plain")).toBe("2026-01-15T12:00:00");
    expect(await saved("instant")).toBe("2026-01-16T12:00:00");
    expect(await saved("midnight")).toBe("2026-01-20T12:00:00");
    expect(await saved("test-build")).toBe("2026-01-25T12:00:00");
  });
});
