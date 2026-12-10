import { beforeEach, describe, expect, it, vi } from "vitest";
import { strToU8, unzipSync, zipSync } from "fflate";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import {
  buildBackupFile,
  generateBackupData,
  importBackup,
  readBackup,
} from "@/utils/backupUtils";
import { isZip, readBackupArchive } from "./backupArchive";

const provider = new LocalDataProvider();

const bytes = (...v: number[]) => new Uint8Array(v).buffer;

beforeEach(async () => {
  vi.stubGlobal("__APP_VERSION__", "0.0.0-test");
  localStorage.clear();
  await db.open();
  await Promise.all(db.tables.map((t) => t.clear()));
});

/** A ledger with two lookalike purchases (same date, payee, amount), each with its own bill. */
const seed = async () => {
  const ledger = await provider.addLedger({ name: "Home", currency: "EUR" });
  const tx = () =>
    provider.addTransaction({
      user_id: ledger.id,
      date: "2026-03-01",
      amount: -20,
      currency: "EUR",
      account: "Bank",
      vendor: "Cafe",
      category: "Food",
    });
  const a = await tx();
  const b = await tx();
  const attach = (id: string, data: ArrayBuffer, sha: string) =>
    provider.saveAttachment({
      transaction_id: id,
      file_name: "bill.webp",
      mime_type: "image/webp",
      size_bytes: data.byteLength,
      original_size_bytes: data.byteLength,
      sha256: sha,
      data,
    });
  await attach(a.id, bytes(1, 1, 1), "first");
  await attach(b.id, bytes(2, 2, 2), "second");
  return { ledger, a, b };
};

const readZip = async (zip: Uint8Array) => {
  const read = await readBackup(zip);
  if (read.type !== "ready") throw new Error(JSON.stringify(read));
  return read;
};

const restore = async (zip: Uint8Array, reset: boolean) => {
  const read = await readZip(zip);
  return importBackup(
    read.data,
    provider,
    { reset, removeUnused: false },
    { attachments: read.attachments, notFound: read.attachmentsNotFound },
  );
};

/** Rewrites one zip entry (rename, move, delete or damage a file). */
const editZip = (
  zip: Uint8Array,
  edit: (files: Record<string, Uint8Array>) => void,
) => {
  const files = unzipSync(zip);
  edit(files);
  return zipSync(files, { level: 0 });
};

describe("backup file", () => {
  it("stays plain JSON when there are no bills", async () => {
    const file = await buildBackupFile(provider);
    expect(file.extension).toBe("json");
    expect(typeof file.content).toBe("string");
  });

  it("is a zip with every bill, named by its own id", async () => {
    await seed();
    const file = await buildBackupFile(provider);
    expect(file.extension).toBe("zip");
    const zip = file.content as Uint8Array;
    expect(isZip(zip)).toBe(true);
    const names = Object.keys(unzipSync(zip));
    expect(names).toContain("backup.json");
    expect(names).toContain("manifest.json");
    // Two lookalike purchases: two separate files, no collision.
    expect(names.filter((n) => n.startsWith("attachments/"))).toHaveLength(2);
  });

  it("restores every bill after a wipe (replace)", async () => {
    const { a, b } = await seed();
    const zip = (await buildBackupFile(provider)).content as Uint8Array;
    await Promise.all(db.tables.map((t) => t.clear()));

    const result = await restore(zip, true);

    expect(result.attachments).toEqual({ restored: 2, not_found: 0 });
    expect(new Uint8Array((await provider.getAttachment(a.id))!.data)).toEqual(
      new Uint8Array([1, 1, 1]),
    );
    expect((await provider.getAttachment(b.id))!.sha256).toBe("second");
  });

  it("bills follow their transactions into added ledgers", async () => {
    await seed();
    const zip = (await buildBackupFile(provider)).content as Uint8Array;

    const result = await restore(zip, false);

    expect(result.attachments.restored).toBe(2);
    const added = result.added[0].id;
    expect(await provider.getAttachmentStorage(added)).toMatchObject({
      count: 2,
    });
    // The original ledger keeps its own two bills.
    expect(
      (await provider.exportAttachments()).map((x) => x.info.ledger_id),
    ).toHaveLength(4);
  });

  it("skips and counts a missing, renamed or damaged file; finds a moved one", async () => {
    const { a } = await seed();
    const zip = (await buildBackupFile(provider)).content as Uint8Array;
    const paths = Object.keys(unzipSync(zip)).filter((n) =>
      n.startsWith("attachments/"),
    );

    const missing = editZip(zip, (f) => delete f[paths[0]]);
    expect((await readZip(missing)).attachmentsNotFound).toBe(1);

    const renamed = editZip(zip, (f) => {
      f["attachments/my lunch.webp"] = f[paths[0]];
      delete f[paths[0]];
    });
    expect((await readZip(renamed)).attachmentsNotFound).toBe(1);

    const damaged = editZip(zip, (f) => {
      f[paths[0]] = new Uint8Array([9, 9, 9]);
    });
    expect((await readZip(damaged)).attachmentsNotFound).toBe(1);

    const moved = editZip(zip, (f) => {
      f[`elsewhere/${paths[0].split("/")[1]}`] = f[paths[0]];
      delete f[paths[0]];
    });
    expect((await readZip(moved)).attachmentsNotFound).toBe(0);

    // A missing file never stops the restore.
    await Promise.all(db.tables.map((t) => t.clear()));
    const result = await restore(missing, true);
    expect(result.attachments).toEqual({ restored: 1, not_found: 1 });
    expect(await provider.getTransactionById(a.id)).toBeDefined();
  });

  it("counts a bill whose transaction is not in the backup", async () => {
    const { b } = await seed();
    const zip = (await buildBackupFile(provider)).content as Uint8Array;
    const withoutB = editZip(zip, (f) => {
      const backup = JSON.parse(new TextDecoder().decode(f["backup.json"]));
      backup.data.transactions = backup.data.transactions.filter(
        (t: { id: string }) => t.id !== b.id,
      );
      f["backup.json"] = strToU8(JSON.stringify(backup));
    });
    await Promise.all(db.tables.map((t) => t.clear()));
    const result = await restore(withoutB, true);
    expect(result.attachments).toEqual({ restored: 1, not_found: 1 });
  });

  it("an old JSON backup still restores, keeping bills of transactions that come back", async () => {
    const { a } = await seed();
    const envelope = await generateBackupData(provider);
    const read = await readBackup(JSON.stringify(envelope));
    if (read.type !== "ready") throw new Error("not ready");
    expect(read.attachments).toEqual([]);
    await importBackup(read.data, provider, {
      reset: true,
      removeUnused: false,
    });
    expect(await provider.getAttachment(a.id)).toBeDefined();
  });

  it("encrypted: stays a text file and carries the bills", async () => {
    const { a } = await seed();
    const file = await buildBackupFile(provider, { password: "pw" });
    expect(file.extension).toBe("lock");
    expect(typeof file.content).toBe("string");
    expect((await readBackup(file.content as string)).type).toBe("encrypted");
    const read = await readBackup(file.content as string, "pw");
    if (read.type !== "ready") throw new Error("not ready");
    expect(read.attachments).toHaveLength(2);
    await Promise.all(db.tables.map((t) => t.clear()));
    await importBackup(
      read.data,
      provider,
      { reset: true, removeUnused: false },
      { attachments: read.attachments, notFound: 0 },
    );
    expect(await provider.getAttachment(a.id)).toBeDefined();
  });

  it("a zip without backup.json is refused cleanly", async () => {
    const bad = zipSync({ "x.txt": strToU8("hi") });
    expect((await readBackup(bad)).type).toBe("error");
    await expect(readBackupArchive(bad)).rejects.toThrow();
  });
});
