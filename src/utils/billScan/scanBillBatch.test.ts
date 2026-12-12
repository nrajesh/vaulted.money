import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { needsAttention, rowIsComplete, scanBillBatch } from "./scanBillBatch";
import { saveScannedBills } from "./saveScannedBills";
import { undoRun } from "@/utils/changeHistory";

const converted = (sha256: string) => ({
  file_name: "bill.webp",
  mime_type: "image/webp" as const,
  size_bytes: 3,
  original_size_bytes: 3,
  sha256,
  data: new Uint8Array([1, 2, 3]).buffer,
});

const file = (name: string) => new File([name], name, { type: "image/jpeg" });

const deps = (
  texts: Record<string, string>,
  hashes: Record<string, string>,
) => ({
  convert: vi.fn(async (f: File) => {
    if (f.name === "huge.jpg") throw new Error("too large");
    return converted(hashes[f.name] ?? f.name);
  }),
  readText: vi.fn(async (f: File) => texts[f.name] ?? ""),
  findSameFile: vi.fn(async (sha: string) =>
    sha === "already"
      ? { vendor: "Corner Kiosk", date: "1 Mar 2026" }
      : undefined,
  ),
  isTooLarge: (error: unknown) => (error as Error).message === "too large",
});

describe("scanBillBatch", () => {
  it("reads each bill in turn, marks same files, keeps going after a failure", async () => {
    const progress: number[] = [];
    const bills = await scanBillBatch(
      [
        file("a.jpg"),
        file("b.jpg"),
        file("copy.jpg"),
        file("huge.jpg"),
        file("old.jpg"),
      ],
      deps(
        {
          "a.jpg": "Corner Kiosk\n2026-03-01\nTotal 12.50",
          "b.jpg": "Corner Kiosk\n2026-03-01\nTotal 12.50",
        },
        { "copy.jpg": "a.jpg", "old.jpg": "already" },
      ),
      { onProgress: (done) => progress.push(done) },
    );
    expect(progress).toEqual([0, 1, 2, 3, 4, 5]);
    expect(bills.map((b) => b.fileName)).toEqual([
      "a.jpg",
      "b.jpg",
      "copy.jpg",
      "huge.jpg",
      "old.jpg",
    ]);
    // Same date, payee and amount but a different file: not a duplicate.
    expect(bills[1].sameFile).toBeUndefined();
    expect(bills[1].fields.amount?.value).toBe(12.5);
    expect(bills[2].sameFile).toEqual({ inBatch: true });
    expect(bills[3].error).toBe("too_large");
    expect(bills[3].file).toBeUndefined();
    expect(bills[4].sameFile).toMatchObject({ vendor: "Corner Kiosk" });
    // An unreadable photo still becomes a row to fill in by hand.
    expect(needsAttention(bills[4])).toBe(true);
  });

  it("does not mark a row for a payee that is new but read clearly", () => {
    const bill = {
      index: 0,
      fileName: "a.jpg",
      fields: {
        date: { value: "2026-11-14", confidence: "high" as const },
        amount: { value: 6, confidence: "high" as const },
        payee: { value: "Harbour Bakery", isNew: true },
      },
    };
    expect(needsAttention(bill as never)).toBe(false);
  });

  it("stops before the next bill when cancelled and returns what it read", async () => {
    const controller = new AbortController();
    const d = deps({}, {});
    d.readText.mockImplementation(async () => {
      controller.abort();
      return "";
    });
    const bills = await scanBillBatch([file("a.jpg"), file("b.jpg")], d, {
      signal: controller.signal,
    });
    expect(bills).toHaveLength(1);
    expect(d.convert).toHaveBeenCalledTimes(1);
  });

  it("a row is complete only with a date, a payee and an amount", () => {
    const row = {
      index: 0,
      date: "2026-03-01",
      vendor: "Kiosk",
      amount: "4",
      ticked: true,
    };
    expect(rowIsComplete(row)).toBe(true);
    expect(rowIsComplete({ ...row, vendor: " " })).toBe(false);
    expect(rowIsComplete({ ...row, amount: "0" })).toBe(false);
  });
});

describe("saveScannedBills", () => {
  const provider = new LocalDataProvider();
  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((t) => t.clear()));
  });

  it("adds the transactions with their bills as one undoable history entry", async () => {
    const ledger = await provider.addLedger({ name: "Home", currency: "EUR" });
    const { added, billsFailed, runId } = await saveScannedBills(
      provider,
      ledger.id,
      [
        {
          date: "2026-03-01",
          vendor: "Kiosk",
          amount: 12.5,
          file: converted("a"),
        },
        {
          date: "2026-03-01",
          vendor: "Kiosk",
          amount: 12.5,
          file: converted("b"),
        },
        { date: "2026-03-02", vendor: "Bakery", amount: 3 },
      ],
      { account: "Bank", currency: "EUR", category: "Food" },
    );
    expect(billsFailed).toBe(0);
    expect(added.map((t) => t.amount)).toEqual([-12.5, -12.5, -3]);
    expect((await provider.getAttachment(added[0].id))?.sha256).toBe("a");
    expect((await provider.getAttachment(added[1].id))?.sha256).toBe("b");
    expect(await provider.getAttachment(added[2].id)).toBeUndefined();
    // New payees are listed, as a single add would list them.
    const vendors = (await provider.getAllVendors(ledger.id)).map(
      (v) => v.name,
    );
    expect(vendors).toEqual(expect.arrayContaining(["Kiosk", "Bakery"]));

    const run = await provider.getChangeRun(runId!);
    expect(run).toMatchObject({ action: "bill_scan", undoable: true });
    expect(run!.rows.map((r) => r.kind)).toEqual(["added", "added", "added"]);

    // Undo removes the transactions, and their bills with them.
    expect(await undoRun(provider, runId!)).toMatchObject({ undone: 3 });
    expect(await provider.getTransactions(ledger.id)).toEqual([]);
    expect(await provider.listAttachmentInfos()).toEqual([]);
  });
});
