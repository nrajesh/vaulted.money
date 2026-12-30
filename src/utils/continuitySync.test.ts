import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AttachmentInfo, DataProvider } from "@/types/dataProvider";
import {
  canonicalJson,
  conflictFileName,
  createContinuitySync,
  decideSync,
  decodeBillFile,
  decodeSyncFile,
  encodeSyncFile,
  fingerprintBooks,
  SYNC_FILE_NAME,
  type SyncMemory,
} from "./continuitySync";

beforeEach(() => {
  vi.stubGlobal("__APP_VERSION__", "0.0.0-test");
});

type Books = { transactions: { id: string; amount: number }[] } & Record<
  string,
  unknown
>;

/** A device: its books, an export/import pair and its own sync memory. */
const makeDevice = (initial: Books) => {
  let books: Books = structuredClone(initial);
  let lastHash: string | null = null;
  let booksReplaced = false;
  // Attached bills: details and bytes, kept apart as the app keeps them.
  let bills: AttachmentInfo[] = [];
  const billFiles = new Map<string, ArrayBuffer>();
  const dataProvider = {
    exportData: vi.fn(async () => structuredClone(books)),
    importData: vi.fn(async (data: unknown) => {
      // The real import ignores the bill list; bills are synced apart.
      const { attachments: _ignored, ...rest } = structuredClone(data as Books);
      books = rest as Books;
      const ids = new Set(books.transactions.map((t) => t.id));
      bills = bills.filter((b) => ids.has(b.transaction_id));
    }),
    listAttachmentInfos: vi.fn(async () => structuredClone(bills)),
    listAttachmentsWithoutFile: vi.fn(async () =>
      bills.filter((b) => !billFiles.has(b.id)),
    ),
    getAttachmentFile: vi.fn(async (id: string) => billFiles.get(id)),
    putAttachmentFile: vi.fn(async (id: string, data: ArrayBuffer) => {
      if (!bills.some((b) => b.id === id)) return false;
      billFiles.set(id, data);
      return true;
    }),
    syncAttachmentRows: vi.fn(async (infos: AttachmentInfo[]) => {
      const wanted = new Set(infos.map((i) => i.id));
      for (const b of bills) if (!wanted.has(b.id)) billFiles.delete(b.id);
      const have = new Set(bills.map((b) => b.id));
      bills = [
        ...bills.filter((b) => wanted.has(b.id)),
        ...infos.filter((i) => !have.has(i.id)),
      ];
    }),
  } as unknown as DataProvider;
  const memory: SyncMemory = {
    getLastHash: () => lastHash,
    setLastHash: (hash) => {
      lastHash = hash;
    },
    getBooksReplaced: () => booksReplaced,
    setBooksReplaced: (replaced) => {
      booksReplaced = replaced;
    },
  };
  return {
    dataProvider,
    memory,
    get books() {
      return books;
    },
    get bills() {
      return bills;
    },
    billFiles,
    attach(info: AttachmentInfo, data: ArrayBuffer) {
      bills = [
        ...bills.filter((b) => b.transaction_id !== info.transaction_id),
        info,
      ];
      billFiles.set(info.id, data);
    },
    removeBill(id: string) {
      bills = bills.filter((b) => b.id !== id);
      billFiles.delete(id);
    },
    edit(update: (current: Books) => Books) {
      books = update(structuredClone(books));
    },
  };
};

/** A shared folder, as iCloud Drive or Dropbox would present it. */
const makeFolder = () => {
  const files = new Map<string, string>();
  return {
    files,
    io: {
      read: async (_folder: unknown, name: string, subfolder?: string) => {
        const text = files.get(subfolder ? `${subfolder}/${name}` : name);
        if (text === undefined) {
          const error = new Error("not here");
          error.name = "NotFoundError";
          throw error;
        }
        return text;
      },
      write: async (
        _folder: unknown,
        name: string,
        content: string,
        subfolder?: string,
      ) => {
        files.set(subfolder ? `${subfolder}/${name}` : name, content);
      },
      deleteBill: async (
        _folder: unknown,
        name: string,
        subfolder?: string,
      ) => {
        files.delete(subfolder ? `${subfolder}/${name}` : name);
      },
    },
  };
};

const startSync = (
  device: ReturnType<typeof makeDevice>,
  folder: ReturnType<typeof makeFolder>,
  passphrase: string | null = null,
  now = () => new Date(2026, 10, 21, 15, 30, 5),
) => {
  const engine = createContinuitySync({
    io: folder.io,
    memory: device.memory,
    now,
  });
  const onLoaded = vi.fn();
  engine.configure({
    dataProvider: device.dataProvider,
    folder: "shared",
    passphrase,
    onLoaded,
  });
  return { engine, onLoaded };
};

const coffee = { id: "t1", amount: -4 };
const rent = { id: "t2", amount: -900 };
const salary = { id: "t3", amount: 2500 };

describe("decideSync", () => {
  it.each([
    [{ localHash: "a", fileHash: null, lastHash: null }, "push"],
    [{ localHash: "a", fileHash: "a", lastHash: null }, "in-sync"],
    [{ localHash: "a", fileHash: "b", lastHash: "a" }, "pull"],
    [{ localHash: "b", fileHash: "a", lastHash: "a" }, "push"],
    [{ localHash: "b", fileHash: "c", lastHash: "a" }, "conflict"],
    // Never synced from here and the copies differ: ask, do not guess.
    [{ localHash: "b", fileHash: "c", lastHash: null }, "conflict"],
  ] as const)("%o → %s", (input, expected) => {
    expect(decideSync(input)).toBe(expected);
  });
});

describe("fingerprintBooks", () => {
  it("ignores key order, row order, settings and last-opened times", async () => {
    const a = await fingerprintBooks({
      transactions: [coffee, rent],
      ledgers: [{ id: "l1", name: "Home", last_accessed: "2026-01-01" }],
      theme: "dark",
      exportedAt: "2026-01-01",
    });
    const b = await fingerprintBooks({
      transactions: [
        { amount: -900, id: "t2" },
        { amount: -4, id: "t1" },
      ],
      ledgers: [{ name: "Home", id: "l1", last_accessed: "2026-11-21" }],
      theme: "light",
      exportedAt: "2026-11-21",
    });
    expect(a).toBe(b);
  });

  it("changes when a transaction changes", async () => {
    const before = await fingerprintBooks({ transactions: [coffee] });
    const after = await fingerprintBooks({
      transactions: [{ ...coffee, amount: -5 }],
    });
    expect(before).not.toBe(after);
  });

  it("writes keys in a stable order", () => {
    expect(canonicalJson({ b: 1, a: [{ d: 2, c: undefined }] })).toBe(
      '{"a":[{"d":2}],"b":1}',
    );
  });
});

describe("sync file format", { timeout: 30_000 }, () => {
  const envelope = {
    appVersion: "2.0.0",
    schemaVersion: 8,
    exportTimestamp: "2026-11-21T00:00:00Z",
    data: { transactions: [coffee] },
  };

  it("round-trips an encrypted file and hides its contents", async () => {
    const text = await encodeSyncFile(envelope, "correct horse");
    // Look for the quoted id: random base64 ciphertext contains a bare "t1"
    // now and then, but never a double quote.
    expect(text).not.toContain('"t1"');
    const decoded = await decodeSyncFile(text, ["correct horse"]);
    expect(decoded).toEqual({
      kind: "ok",
      savedAt: envelope.exportTimestamp,
      data: envelope.data,
      usedPassphrase: "correct horse",
    });
  });

  it("reports a locked file and a wrong passphrase", async () => {
    const text = await encodeSyncFile(envelope, "correct horse");
    expect(await decodeSyncFile(text, [null])).toEqual({ kind: "locked" });
    expect(await decodeSyncFile(text, ["battery staple"])).toEqual({
      kind: "wrong-passphrase",
    });
  });

  it("opens with the previous passphrase after a change", async () => {
    const text = await encodeSyncFile(envelope, "old passphrase");
    const decoded = await decodeSyncFile(text, [
      "new passphrase",
      "old passphrase",
    ]);
    expect(decoded).toMatchObject({
      kind: "ok",
      usedPassphrase: "old passphrase",
    });
  });

  it("refuses a file from a newer layout", async () => {
    const text = JSON.stringify({ ...envelope, schemaVersion: 99 });
    expect(await decodeSyncFile(text, [null])).toEqual({
      kind: "newer-version",
      schemaVersion: 99,
    });
  });

  it("reads plain files and bare legacy data", async () => {
    expect(
      await decodeSyncFile(JSON.stringify(envelope), [null]),
    ).toMatchObject({ kind: "ok", usedPassphrase: null });
    expect(
      await decodeSyncFile(JSON.stringify({ transactions: [] }), [null]),
    ).toMatchObject({ kind: "ok" });
    expect(await decodeSyncFile(null, [null])).toEqual({ kind: "missing" });
  });

  it("names conflict copies by local time", () => {
    expect(conflictFileName(new Date(2026, 10, 21, 9, 5, 7))).toBe(
      "ledger-conflict-2026-11-21-090507.json",
    );
  });
});

describe("continuity sync between two devices", { timeout: 30_000 }, () => {
  it("writes the first copy, then carries a change to the other device", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const desktop = makeDevice({ transactions: [coffee] });

    await startSync(phone, folder).engine.syncNow();
    expect(folder.files.has(SYNC_FILE_NAME)).toBe(true);

    const desktopSync = startSync(desktop, folder);
    await desktopSync.engine.syncNow();
    expect(desktopSync.engine.getStatus().state).toBe("idle");

    // The phone records a purchase; the desktop picks it up on opening.
    phone.edit((books) => ({
      ...books,
      transactions: [...books.transactions, rent],
    }));
    await startSync(phone, folder).engine.syncNow();
    await desktopSync.engine.syncNow();

    expect(desktop.books.transactions).toEqual([coffee, rent]);
    expect(desktopSync.onLoaded).toHaveBeenCalledTimes(1);
  });

  it("ignores a sync that was still running when the folder changed", async () => {
    const oldFolder = makeFolder();
    const newFolder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    // The old folder already matches this device, so a run that finished
    // would record its fingerprint as the last sync.
    const other = makeDevice({ transactions: [coffee] });
    await startSync(other, oldFolder).engine.syncNow();

    // Hold the read of the old folder until the folder has been changed.
    let releaseRead: () => void = () => {};
    const readGate = new Promise<void>((resolve) => {
      releaseRead = resolve;
    });
    const engine = createContinuitySync({
      io: {
        read: async (folder, name) => {
          if (folder === "old") {
            await readGate;
            return oldFolder.io.read(folder, name);
          }
          return newFolder.io.read(folder, name);
        },
        write: (folder, name, content) =>
          (folder === "old" ? oldFolder : newFolder).io.write(
            folder,
            name,
            content,
          ),
      },
      memory: phone.memory,
      now: () => new Date(2026, 10, 21, 15, 30, 5),
    });
    const base = {
      dataProvider: phone.dataProvider,
      passphrase: null,
      onLoaded: vi.fn(),
    };
    engine.configure({ ...base, folder: "old" });
    const running = engine.syncNow();
    // Let the run start and reach the (held) read of the old folder.
    await new Promise((resolve) => setTimeout(resolve, 0));

    engine.configure({ ...base, folder: "new" });
    engine.forget();
    releaseRead();
    await running;

    // The stale run neither loaded the old folder, recorded a last sync,
    // nor wrote into the new folder.
    expect(phone.dataProvider.importData).not.toHaveBeenCalled();
    expect(phone.memory.getLastHash()).toBeNull();
    expect(newFolder.files.size).toBe(0);
    expect(phone.books.transactions).toEqual([coffee]);
  });

  it("does not overwrite this device's unsynced change with an old file", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const phoneSync = startSync(phone, folder);
    await phoneSync.engine.syncNow();

    // Edited here; the app is reopened before the change was written out.
    phone.edit((books) => ({ ...books, transactions: [coffee, salary] }));
    await phoneSync.engine.syncNow();

    expect(phone.books.transactions).toEqual([coffee, salary]);
    expect(phone.dataProvider.importData).not.toHaveBeenCalled();
    const decoded = await decodeSyncFile(folder.files.get(SYNC_FILE_NAME)!, [
      null,
    ]);
    expect(decoded).toMatchObject({
      data: { transactions: [coffee, salary] },
    });
  });

  it("asks when both devices changed, and keeps the other copy aside", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const desktop = makeDevice({ transactions: [coffee] });
    const phoneSync = startSync(phone, folder);
    const desktopSync = startSync(desktop, folder);
    await phoneSync.engine.syncNow();
    await desktopSync.engine.syncNow();

    phone.edit((books) => ({ ...books, transactions: [coffee, rent] }));
    desktop.edit((books) => ({ ...books, transactions: [coffee, salary] }));
    await phoneSync.engine.syncNow();
    await desktopSync.engine.syncNow();

    const status = desktopSync.engine.getStatus();
    expect(status).toMatchObject({
      state: "conflict",
      conflictFile: "ledger-conflict-2026-11-21-153005.json",
      firstSync: false,
      device: { transactions: 2 },
      folder: { transactions: 2, savedAt: expect.any(String) },
    });
    // Further changes wait for the answer instead of deciding it.
    await desktopSync.engine.syncNow();
    expect(desktop.books.transactions).toEqual([coffee, salary]);

    await desktopSync.engine.resolveConflict("this-device");
    const kept = await decodeSyncFile(folder.files.get(SYNC_FILE_NAME)!, [
      null,
    ]);
    const aside = await decodeSyncFile(
      folder.files.get("ledger-conflict-2026-11-21-153005.json")!,
      [null],
    );
    expect(kept).toMatchObject({ data: { transactions: [coffee, salary] } });
    expect(aside).toMatchObject({ data: { transactions: [coffee, rent] } });
    expect(desktopSync.engine.getStatus().state).toBe("idle");
  });

  it("an import that replaced everything wins, with the folder's copy kept aside", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const desktop = makeDevice({ transactions: [coffee] });
    const phoneSync = startSync(phone, folder);
    const desktopSync = startSync(desktop, folder);
    await phoneSync.engine.syncNow();
    await desktopSync.engine.syncNow();
    desktop.edit((books) => ({ ...books, transactions: [coffee, salary] }));
    await desktopSync.engine.syncNow();

    phone.edit((books) => ({ ...books, transactions: [rent] }));
    phoneSync.engine.booksReplaced();
    // The app reloads after such an import: a fresh engine, the same memory.
    const reopened = startSync(phone, folder);
    await reopened.engine.syncNow();

    expect(reopened.engine.getStatus().state).toBe("idle");
    expect(phone.books.transactions).toEqual([rent]);
    const read = async (name: string) =>
      decodeSyncFile(folder.files.get(name)!, [null]);
    expect(await read(SYNC_FILE_NAME)).toMatchObject({
      data: { transactions: [rent] },
    });
    expect(await read("ledger-conflict-2026-11-21-153005.json")).toMatchObject({
      data: { transactions: [coffee, salary] },
    });

    // It counts once: the next clash is asked about again.
    phone.edit((books) => ({ ...books, transactions: [rent, coffee] }));
    await desktopSync.engine.syncNow();
    desktop.edit((books) => ({ ...books, transactions: [rent, salary] }));
    await desktopSync.engine.syncNow();
    await reopened.engine.syncNow();
    expect(reopened.engine.getStatus().state).toBe("conflict");
  });

  it("does not load the folder over an edit made while it was reading", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const desktop = makeDevice({ transactions: [coffee] });
    const phoneSync = startSync(phone, folder);
    await phoneSync.engine.syncNow();
    const desktopSync = startSync(desktop, folder);
    await desktopSync.engine.syncNow();
    desktop.edit((books) => ({ ...books, transactions: [coffee, salary] }));
    await desktopSync.engine.syncNow();

    // The edit lands after the books were compared, before they are replaced.
    const stop = phoneSync.engine.subscribe(() => {
      const status = phoneSync.engine.getStatus();
      if (status.state !== "syncing" || !status.loading) return;
      stop();
      phone.edit((books) => ({ ...books, transactions: [coffee, rent] }));
    });
    await phoneSync.engine.syncNow();

    expect(phone.books.transactions).toEqual([coffee, rent]);
    expect(phone.dataProvider.importData).not.toHaveBeenCalled();
    phoneSync.engine.configure(null);
  });

  it("can take the other device's copy and keep this one aside", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const desktop = makeDevice({ transactions: [salary] });
    await startSync(phone, folder).engine.syncNow();
    const desktopSync = startSync(desktop, folder);
    await desktopSync.engine.syncNow();
    expect(desktopSync.engine.getStatus()).toMatchObject({
      state: "conflict",
      firstSync: true,
    });

    await desktopSync.engine.resolveConflict("sync-folder");
    expect(desktop.books.transactions).toEqual([coffee]);
    const aside = await decodeSyncFile(
      folder.files.get("ledger-conflict-2026-11-21-153005.json")!,
      [null],
    );
    expect(aside).toMatchObject({ data: { transactions: [salary] } });
  });

  it("encrypts the file and stops on a device without the passphrase", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    await startSync(phone, folder, "correct horse").engine.syncNow();
    // Quoted, because random base64 ciphertext can contain a bare "t1".
    expect(folder.files.get(SYNC_FILE_NAME)).not.toContain('"t1"');

    const desktop = makeDevice({ transactions: [salary] });
    const locked = startSync(desktop, folder);
    await locked.engine.syncNow();
    expect(locked.engine.getStatus()).toEqual({ state: "locked" });
    // The unreadable file is left alone.
    const stillEncrypted = await decodeSyncFile(
      folder.files.get(SYNC_FILE_NAME)!,
      ["correct horse"],
    );
    expect(stillEncrypted).toMatchObject({
      data: { transactions: [coffee] },
    });
  });

  it("never loads a plain file when this device has a passphrase", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const { engine, onLoaded } = startSync(phone, folder, "correct horse");
    await engine.syncNow();

    // Someone with access to the folder swaps in an unencrypted file.
    folder.files.set(
      SYNC_FILE_NAME,
      await encodeSyncFile(
        {
          appVersion: "0.0.0-test",
          schemaVersion: 8,
          data: { transactions: [rent] },
        },
        null,
      ),
    );
    await engine.syncNow();

    expect(engine.getStatus()).toEqual({ state: "unprotected-file" });
    expect(phone.dataProvider.importData).not.toHaveBeenCalled();
    expect(onLoaded).not.toHaveBeenCalled();
    expect(phone.books.transactions).toEqual([coffee]);
  });

  it("does not offer a plain file as a conflict choice either", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const { engine } = startSync(phone, folder, "correct horse");
    await engine.syncNow();

    // Both sides changed since the last sync: normally the user is asked.
    folder.files.set(
      SYNC_FILE_NAME,
      await encodeSyncFile(
        {
          appVersion: "0.0.0-test",
          schemaVersion: 8,
          data: { transactions: [rent] },
        },
        null,
      ),
    );
    phone.edit((books) => ({ ...books, transactions: [coffee, salary] }));
    await engine.syncNow();

    expect(engine.getStatus()).toEqual({ state: "unprotected-file" });
    await engine.resolveConflict("sync-folder");
    expect(phone.dataProvider.importData).not.toHaveBeenCalled();
    expect(phone.books.transactions).toEqual([coffee, salary]);
  });

  it("still upgrades a plain file after a passphrase is set", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const { engine, onLoaded } = startSync(phone, folder);
    await engine.syncNow();

    engine.configure({
      dataProvider: phone.dataProvider,
      folder: "shared",
      passphrase: "new passphrase",
      onLoaded,
    });
    await engine.syncNow();
    expect(
      await decodeSyncFile(folder.files.get(SYNC_FILE_NAME)!, [
        "new passphrase",
      ]),
    ).toMatchObject({ kind: "ok", usedPassphrase: "new passphrase" });

    // A device with local changes since its last sync also overwrites it.
    folder.files.set(
      SYNC_FILE_NAME,
      await encodeSyncFile(
        {
          appVersion: "0.0.0-test",
          schemaVersion: 8,
          data: { transactions: [coffee] },
        },
        null,
      ),
    );
    phone.edit((books) => ({ ...books, transactions: [coffee, salary] }));
    await engine.syncNow();
    expect(
      await decodeSyncFile(folder.files.get(SYNC_FILE_NAME)!, [
        "new passphrase",
      ]),
    ).toMatchObject({
      kind: "ok",
      data: { transactions: [coffee, salary] },
    });
  });

  it("re-encrypts the file when the passphrase is set or changed", async () => {
    const folder = makeFolder();
    const phone = makeDevice({ transactions: [coffee] });
    const { engine, onLoaded } = startSync(phone, folder);
    await engine.syncNow();
    expect(folder.files.get(SYNC_FILE_NAME)).toContain("t1");

    const configure = (passphrase: string | null) =>
      engine.configure({
        dataProvider: phone.dataProvider,
        folder: "shared",
        passphrase,
        onLoaded,
      });

    configure("first passphrase");
    await engine.syncNow();
    expect(
      await decodeSyncFile(folder.files.get(SYNC_FILE_NAME)!, [
        "first passphrase",
      ]),
    ).toMatchObject({ kind: "ok" });

    configure("second passphrase");
    await engine.syncNow();
    expect(
      await decodeSyncFile(folder.files.get(SYNC_FILE_NAME)!, [
        "second passphrase",
      ]),
    ).toMatchObject({ kind: "ok", usedPassphrase: "second passphrase" });

    configure(null);
    await engine.syncNow();
    expect(folder.files.get(SYNC_FILE_NAME)).toContain("t1");
  });

  it("loads the folder's copy on a device with nothing on it, without asking", async () => {
    const folder = makeFolder();
    const books = {
      ledgers: [{ id: "l1", name: "Home" }],
      transactions: [coffee],
    };
    const desktop = makeDevice(books);
    await startSync(desktop, folder).engine.syncNow();
    const written = folder.files.get(SYNC_FILE_NAME);

    // A new install: settings may exist, but no ledger and no transactions.
    const phone = makeDevice({ ledgers: [], transactions: [] });
    const { engine, onLoaded } = startSync(phone, folder);
    await engine.syncNow();

    expect(engine.getStatus().state).not.toBe("conflict");
    expect(phone.books).toEqual(books);
    expect(onLoaded).toHaveBeenCalled();
    expect(folder.files.get(SYNC_FILE_NAME)).toBe(written);
  });

  it("still asks when a device that synced before has since been emptied", async () => {
    const folder = makeFolder();
    const books = {
      ledgers: [{ id: "l1", name: "Home" }],
      transactions: [coffee],
    };
    const desktop = makeDevice(books);
    const phone = makeDevice(books);
    await startSync(desktop, folder).engine.syncNow();
    const phoneSync = startSync(phone, folder);
    await phoneSync.engine.syncNow();

    // Both change: the phone deletes everything, the desktop adds to it.
    phone.edit(() => ({ ledgers: [], transactions: [] }));
    desktop.edit((current) => ({ ...current, transactions: [coffee, rent] }));
    await startSync(desktop, folder).engine.syncNow();
    await phoneSync.engine.syncNow();

    expect(phoneSync.engine.getStatus().state).toBe("conflict");
  });

  it("batches a burst of changes into one write", async () => {
    const folder = makeFolder();
    const write = vi.spyOn(folder.io, "write");
    const phone = makeDevice({ transactions: [coffee] });
    const engine = createContinuitySync({
      io: folder.io,
      memory: phone.memory,
      changeDelayMs: 10,
    });
    engine.configure({
      dataProvider: phone.dataProvider,
      folder: "shared",
      passphrase: null,
      onLoaded: vi.fn(),
    });
    engine.notifyChange();
    engine.notifyChange();
    engine.notifyChange();
    await new Promise((resolve) => setTimeout(resolve, 50));
    // Waits for the queued sync; finds nothing new to write.
    await engine.syncNow();
    expect(write).toHaveBeenCalledTimes(1);
  });
});

describe(
  "attached bills between two partners (spec 036)",
  { timeout: 30_000 },
  () => {
    const bill = (id: string, transactionId: string): AttachmentInfo => ({
      id,
      transaction_id: transactionId,
      ledger_id: "l1",
      file_name: "bill.webp",
      mime_type: "image/webp",
      size_bytes: 3,
      original_size_bytes: 3,
      sha256: `hash-${id}`,
      created_at: "2026-12-10T10:00:00.000Z",
    });
    const bytes = (n: number) => new Uint8Array([n, n, n]).buffer;
    const billFiles = (folder: ReturnType<typeof makeFolder>) =>
      [...folder.files.keys()].filter((name) =>
        name.startsWith("bills/vm-bill-"),
      );

    /** Both partners in step with one shared purchase. */
    const pair = async (passphrase: string | null = null) => {
      const folder = makeFolder();
      const mine = makeDevice({ transactions: [coffee] });
      const theirs = makeDevice({ transactions: [coffee] });
      const mySync = startSync(mine, folder, passphrase);
      const theirSync = startSync(theirs, folder, passphrase);
      await mySync.engine.syncNow();
      await theirSync.engine.syncNow();
      return { folder, mine, theirs, mySync, theirSync };
    };

    it("books without bills keep the fingerprint they had before", async () => {
      const books = { ledgers: [], transactions: [coffee] };
      expect(await fingerprintBooks({ ...books, attachments: [] })).toBe(
        await fingerprintBooks(books),
      );
      expect(
        await fingerprintBooks({ ...books, attachments: [bill("b1", "t1")] }),
      ).not.toBe(await fingerprintBooks(books));
    });

    it("a bill one partner attaches reaches the other, bytes and all", async () => {
      const { folder, mine, theirs, mySync, theirSync } = await pair("secret");
      mine.attach(bill("b1", "t1"), bytes(7));
      await mySync.engine.syncNow();
      expect(billFiles(folder)).toEqual(["bills/vm-bill-b1.json"]);
      // Encrypted like the sync file.
      expect(folder.files.get("bills/vm-bill-b1.json")).toContain("ciphertext");

      await theirSync.engine.syncNow();
      expect(theirs.bills.map((b) => b.id)).toEqual(["b1"]);
      expect(new Uint8Array(theirs.billFiles.get("b1")!)).toEqual(
        new Uint8Array([7, 7, 7]),
      );

      // Next round on both sides: in step, nothing written again.
      const writes = folder.files.size;
      const before = folder.files.get(SYNC_FILE_NAME);
      await theirSync.engine.syncNow();
      await mySync.engine.syncNow();
      expect(folder.files.size).toBe(writes);
      expect(folder.files.get(SYNC_FILE_NAME)).toBe(before);
      expect(mySync.engine.getStatus().state).toBe("idle");
    });

    it("a bill file that has not arrived yet is waited for, not deleted", async () => {
      const { folder, mine, theirs, mySync, theirSync } = await pair();
      mine.attach(bill("b1", "t1"), bytes(1));
      await mySync.engine.syncNow();
      // The cloud delivered ledger.json first; the bill file is late.
      const late = folder.files.get("bills/vm-bill-b1.json")!;
      folder.files.delete("bills/vm-bill-b1.json");

      await theirSync.engine.syncNow();
      expect(theirs.bills.map((b) => b.id)).toEqual(["b1"]);
      expect(theirs.billFiles.has("b1")).toBe(false);
      // Still in step, so the partner's next sync does not remove it.
      await theirSync.engine.syncNow();
      await mySync.engine.syncNow();
      expect(mine.bills.map((b) => b.id)).toEqual(["b1"]);
      expect(mine.billFiles.has("b1")).toBe(true);

      // The file arrives; the next sync fills it in.
      folder.files.set("bills/vm-bill-b1.json", late);
      await theirSync.engine.syncNow();
      expect(theirs.billFiles.has("b1")).toBe(true);
    });

    it("keeps new bill files in the bills subfolder, not beside ledger.json", async () => {
      const { folder, mine, mySync } = await pair();
      mine.attach(bill("b1", "t1"), bytes(1));
      await mySync.engine.syncNow();
      expect(folder.files.has("bills/vm-bill-b1.json")).toBe(true);
      expect(folder.files.has("vm-bill-b1.json")).toBe(false);
    });

    it("still reads a bill file an older app left beside ledger.json", async () => {
      const { folder, mine, theirs, mySync, theirSync } = await pair();
      mine.attach(bill("b1", "t1"), bytes(4));
      await mySync.engine.syncNow();
      // Move the file to the old location, as an older app wrote it.
      const text = folder.files.get("bills/vm-bill-b1.json")!;
      folder.files.delete("bills/vm-bill-b1.json");
      folder.files.set("vm-bill-b1.json", text);
      await theirSync.engine.syncNow();
      expect(theirs.billFiles.has("b1")).toBe(true);
    });

    it("writes the bill beside ledger.json when the folder refuses a subfolder", async () => {
      const folder = makeFolder();
      const refuse = folder.io.write;
      folder.io.write = async (f, name, content, subfolder) => {
        if (subfolder) throw new Error("no subfolders here");
        return refuse(f, name, content);
      };
      const mine = makeDevice({ transactions: [coffee] });
      const mySync = startSync(mine, folder);
      await mySync.engine.syncNow();
      mine.attach(bill("b1", "t1"), bytes(1));
      await mySync.engine.syncNow();
      expect(folder.files.has("vm-bill-b1.json")).toBe(true);
    });

    it("a late bill locked with the old passphrase is written again with the new one", async () => {
      const { folder, mine, theirs, mySync, theirSync } = await pair("old");
      mine.attach(bill("b1", "t1"), bytes(5));
      await mySync.engine.syncNow();
      // The bill file arrives late on the partner's device.
      const late = folder.files.get("bills/vm-bill-b1.json")!;
      folder.files.delete("bills/vm-bill-b1.json");
      await theirSync.engine.syncNow();
      expect(theirs.billFiles.has("b1")).toBe(false);

      // The partner changes the passphrase, then the old-locked file arrives.
      theirSync.engine.configure({
        dataProvider: theirs.dataProvider,
        folder: "shared",
        passphrase: "new",
        onLoaded: vi.fn(),
      });
      await theirSync.engine.syncNow();
      folder.files.set("bills/vm-bill-b1.json", late);
      await theirSync.engine.syncNow();
      expect(theirs.billFiles.has("b1")).toBe(true);

      // The shared file now opens with the new passphrase alone.
      const rewritten = folder.files.get("bills/vm-bill-b1.json")!;
      expect(rewritten).not.toBe(late);
      expect(await decodeBillFile(rewritten, "b1", ["new"])).not.toBeNull();
      expect(await decodeBillFile(rewritten, "b1", ["old"])).toBeNull();
    });

    it("bill files written plain are written again encrypted when a passphrase is set", async () => {
      const { folder, mine, mySync } = await pair();
      mine.attach(bill("b1", "t1"), bytes(3));
      await mySync.engine.syncNow();
      expect(folder.files.get("bills/vm-bill-b1.json")).not.toContain(
        "ciphertext",
      );

      // Sync is switched off and on again (a screen change does this), so the
      // engine never sees the passphrase change from one value to the other.
      mySync.engine.configure(null);
      mySync.engine.configure({
        dataProvider: mine.dataProvider,
        folder: "shared",
        passphrase: "secret",
        onLoaded: vi.fn(),
      });
      await mySync.engine.syncNow();

      const written = folder.files.get("bills/vm-bill-b1.json")!;
      expect(written).toContain("ciphertext");
      expect(await decodeBillFile(written, "b1", ["secret"])).not.toBeNull();
    });

    it("bill files are written again into a folder whose sync file is gone", async () => {
      const { folder, mine, mySync } = await pair();
      mine.attach(bill("b1", "t1"), bytes(3));
      await mySync.engine.syncNow();
      // The folder was emptied from outside the app.
      folder.files.clear();
      await mySync.engine.syncNow();
      expect(billFiles(folder)).toEqual(["bills/vm-bill-b1.json"]);
    });

    it("bill files come back when only the bills folder was deleted", async () => {
      const { folder, mine, mySync } = await pair();
      mine.attach(bill("b1", "t1"), bytes(3));
      await mySync.engine.syncNow();
      // Only the bill files are removed; ledger.json is untouched.
      for (const name of [...folder.files.keys()]) {
        if (name.startsWith("bills/")) folder.files.delete(name);
      }
      expect(billFiles(folder)).toEqual([]);
      await mySync.engine.syncNow();
      expect(billFiles(folder)).toEqual(["bills/vm-bill-b1.json"]);
    });

    it("a damaged bill file is skipped and the rest goes on", async () => {
      const { folder, mine, theirs, mySync, theirSync } = await pair();
      mine.attach(bill("b1", "t1"), bytes(1));
      await mySync.engine.syncNow();
      folder.files.set(
        "bills/vm-bill-b1.json",
        '{"version":1,"id":"b1","data":"AAAA","data_sha256":"x"}',
      );
      await theirSync.engine.syncNow();
      expect(theirSync.engine.getStatus().state).toBe("idle");
      expect(theirs.billFiles.has("b1")).toBe(false);
    });

    it("removing a bill on one device removes it on the other", async () => {
      const { mine, theirs, mySync, theirSync } = await pair();
      mine.attach(bill("b1", "t1"), bytes(1));
      await mySync.engine.syncNow();
      await theirSync.engine.syncNow();
      expect(theirs.bills).toHaveLength(1);

      mine.removeBill("b1");
      await mySync.engine.syncNow();
      await theirSync.engine.syncNow();
      expect(theirs.bills).toEqual([]);
      expect(theirs.billFiles.size).toBe(0);
    });

    describe("files of removed bills", () => {
      /** Two partners in step, with a clock the test moves. */
      const pairWithClock = async () => {
        let day = 0;
        const now = () => new Date(2026, 10, 1 + day, 12);
        const folder = makeFolder();
        const mine = makeDevice({ transactions: [coffee, rent] });
        const theirs = makeDevice({ transactions: [coffee, rent] });
        const mySync = startSync(mine, folder, null, now).engine;
        const theirSync = startSync(theirs, folder, null, now).engine;
        await mySync.syncNow();
        await theirSync.syncNow();
        mine.attach(bill("old", "t1"), bytes(1));
        mine.attach(bill("kept", "t2"), bytes(2));
        await mySync.syncNow();
        await theirSync.syncNow();
        const later = (days: number) => (day += days);
        return { folder, mine, theirs, mySync, theirSync, later };
      };

      it("a replaced bill's file stays 30 days, then goes; the others stay", async () => {
        const { folder, mine, mySync, later } = await pairWithClock();
        mine.attach(bill("new", "t1"), bytes(3));
        await mySync.syncNow();
        later(29);
        await mySync.syncNow();
        expect(billFiles(folder)).toContain("bills/vm-bill-old.json");
        // Old enough now, but only noted: deleting waits one day more.
        later(1);
        await mySync.syncNow();
        expect(billFiles(folder)).toContain("bills/vm-bill-old.json");
        later(1);
        await mySync.syncNow();
        expect(billFiles(folder).sort()).toEqual([
          "bills/vm-bill-kept.json",
          "bills/vm-bill-new.json",
        ]);
        expect(mySync.getStatus().state).toBe("idle");
      });

      it("never deletes a file this device does not know", async () => {
        const { folder, mySync, later } = await pairWithClock();
        folder.files.set("bills/vm-bill-stranger.json", "{}");
        folder.files.set("bills/holiday.json", "{}");
        await mySync.syncNow();
        later(400);
        await mySync.syncNow();
        expect(folder.files.has("bills/vm-bill-stranger.json")).toBe(true);
        expect(folder.files.has("bills/holiday.json")).toBe(true);
        expect(billFiles(folder)).toHaveLength(3);
      });

      it("a bill that comes back in time keeps its file, and the wait starts over", async () => {
        const { folder, mine, mySync, later } = await pairWithClock();
        mine.removeBill("old");
        await mySync.syncNow();
        later(20);
        mine.attach(bill("old", "t1"), bytes(1));
        await mySync.syncNow();
        later(20);
        mine.removeBill("old");
        await mySync.syncNow();
        later(20);
        await mySync.syncNow();
        expect(billFiles(folder)).toContain("bills/vm-bill-old.json");
      });

      it("a bill that comes back later is written to the folder again", async () => {
        const { folder, mine, theirs, mySync, theirSync, later } =
          await pairWithClock();
        mine.removeBill("old");
        await mySync.syncNow();
        await theirSync.syncNow();
        later(31);
        await mySync.syncNow();
        later(1);
        await mySync.syncNow();
        expect(billFiles(folder)).toEqual(["bills/vm-bill-kept.json"]);
        // The partner did not delete it, but restores a backup that has it.
        theirs.attach(bill("old", "t1"), bytes(1));
        await theirSync.syncNow();
        expect(billFiles(folder)).toContain("bills/vm-bill-old.json");
      });

      it("a device that was away and keeps its own books brings its bill files back", async () => {
        const { folder, mine, theirs, mySync, theirSync, later } =
          await pairWithClock();
        mine.removeBill("old");
        await mySync.syncNow();
        later(31);
        await mySync.syncNow();
        later(1);
        await mySync.syncNow();
        expect(billFiles(folder)).toEqual(["bills/vm-bill-kept.json"]);
        // Away all that time, with an edit of its own: the person is asked.
        theirs.edit((books) => ({ ...books, transactions: [coffee, salary] }));
        await theirSync.syncNow();
        expect(theirSync.getStatus().state).toBe("conflict");
        await theirSync.resolveConflict("this-device");
        expect(billFiles(folder)).toContain("bills/vm-bill-old.json");
      });

      it("a bill that came back survives a device that has not heard of it", async () => {
        const { folder, mine, theirs, mySync, theirSync, later } =
          await pairWithClock();
        mine.removeBill("old");
        await mySync.syncNow();
        await theirSync.syncNow();
        later(40);
        // My cloud service still shows the folder as it was before the return.
        const before = new Map(folder.files);
        theirs.attach(bill("old", "t1"), bytes(1));
        await theirSync.syncNow();
        const after = folder.files.get(SYNC_FILE_NAME) as string;
        folder.files.set(SYNC_FILE_NAME, before.get(SYNC_FILE_NAME) as string);
        await mySync.syncNow();
        // One late delivery is not enough to delete the file.
        expect(billFiles(folder)).toContain("bills/vm-bill-old.json");
        later(2);
        await mySync.syncNow();
        expect(billFiles(folder)).not.toContain("bills/vm-bill-old.json");
        // The change arrives: the device that has the bill puts it back.
        folder.files.set(SYNC_FILE_NAME, after);
        await mySync.syncNow();
        await theirSync.syncNow();
        expect(billFiles(folder)).toContain("bills/vm-bill-old.json");
        await mySync.syncNow();
        expect(mine.billFiles.has("old")).toBe(true);
      });

      it("a file that cannot be deleted does not fail the sync and is tried again", async () => {
        const { folder, mine, mySync, later } = await pairWithClock();
        mine.removeBill("old");
        await mySync.syncNow();
        later(31);
        await mySync.syncNow();
        later(1);
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const failing = vi
          .spyOn(folder.io, "deleteBill")
          .mockRejectedValueOnce(new Error("offline"));
        await mySync.syncNow();
        expect(mySync.getStatus().state).toBe("idle");
        expect(billFiles(folder)).toContain("bills/vm-bill-old.json");
        failing.mockRestore();
        await mySync.syncNow();
        expect(billFiles(folder)).toEqual(["bills/vm-bill-kept.json"]);
        warn.mockRestore();
      });

      it("another folder starts with nothing to delete", async () => {
        const { folder, mine, mySync, later } = await pairWithClock();
        mine.removeBill("old");
        await mySync.syncNow();
        mySync.forget();
        later(31);
        await mySync.syncNow();
        later(31);
        await mySync.syncNow();
        expect(billFiles(folder)).toContain("bills/vm-bill-old.json");
      });
    });

    it("a file from an app before bills removes none", async () => {
      const { folder, mine, mySync } = await pair();
      mine.attach(bill("b1", "t1"), bytes(1));
      await mySync.engine.syncNow();
      // An older partner app rewrote ledger.json without the list and with a new purchase.
      const old = makeDevice({ transactions: [coffee, rent] });
      folder.files.set(
        SYNC_FILE_NAME,
        await encodeSyncFile(
          { appVersion: "old", schemaVersion: 8, data: old.books },
          null,
        ),
      );
      await mySync.engine.syncNow();
      expect(mine.books.transactions).toEqual([coffee, rent]);
      expect(mine.bills.map((b) => b.id)).toEqual(["b1"]);
    });

    it("conflict: either choice keeps the bills of the copy kept", async () => {
      for (const choice of ["this-device", "sync-folder"] as const) {
        const { folder, mine, theirs, mySync, theirSync } = await pair();
        mine.attach(bill("mine", "t1"), bytes(1));
        theirs.edit((books) => ({ ...books, transactions: [coffee, salary] }));
        theirs.attach(bill("theirs", "t3"), bytes(2));
        await theirSync.engine.syncNow();
        await mySync.engine.syncNow();
        expect(mySync.engine.getStatus().state).toBe("conflict");

        await mySync.engine.resolveConflict(choice);
        expect(mySync.engine.getStatus().state).toBe("idle");
        if (choice === "this-device") {
          expect(mine.bills.map((b) => b.id)).toEqual(["mine"]);
          expect(billFiles(folder)).toContain("bills/vm-bill-mine.json");
        } else {
          expect(mine.bills.map((b) => b.id)).toEqual(["theirs"]);
          expect(mine.billFiles.has("theirs")).toBe(true);
        }
      }
    });
  },
);

describe("changes the app makes by itself", () => {
  /** Two devices in step; the other one then adds a salary. */
  const twoDevices = async () => {
    const folder = makeFolder();
    const mine = makeDevice({ transactions: [coffee] });
    const other = makeDevice({ transactions: [coffee] });
    await startSync(mine, folder).engine.syncNow();
    const second = startSync(other, folder).engine;
    await second.syncNow();
    other.edit((b) => ({ transactions: [...b.transactions, salary] }));
    await second.syncNow();
    return { folder, mine };
  };
  const settingsFor = (device: ReturnType<typeof makeDevice>) => ({
    dataProvider: device.dataProvider,
    folder: "shared",
    passphrase: null,
    onLoaded: vi.fn(),
  });

  it("wait for the other device's changes when the app opens", async () => {
    const { folder, mine } = await twoDevices();
    const engine = createContinuitySync({ io: folder.io, memory: mine.memory });
    engine.starting();
    const duePayment = engine.whenCaughtUp().then(() => {
      mine.edit((b) => ({ transactions: [...b.transactions, rent] }));
    });
    // The settings are read a little later.
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(mine.books.transactions).toEqual([coffee]);
    engine.configure(settingsFor(mine));
    void engine.syncNow();
    await duePayment;
    await engine.syncNow();
    expect(engine.getStatus().state).toBe("idle");
    expect(mine.books.transactions).toEqual([coffee, salary, rent]);
    expect([...folder.files.keys()]).toEqual([SYNC_FILE_NAME]);
  });

  it("go ahead with sync off", async () => {
    const engine = createContinuitySync({
      memory: makeDevice({ transactions: [] }).memory,
    });
    await engine.whenCaughtUp(60_000);
    engine.starting();
    const waiting = engine.whenCaughtUp(60_000);
    engine.configure(null);
    await waiting;
  });

  it("go ahead when the folder does not answer in time", async () => {
    const device = makeDevice({ transactions: [coffee] });
    const engine = createContinuitySync({
      io: { read: () => new Promise(() => {}), write: async () => {} },
      memory: device.memory,
    });
    engine.configure(settingsFor(device));
    void engine.syncNow();
    await engine.whenCaughtUp(10);
    expect(engine.getStatus().state).toBe("syncing");
  });
});

describe("three devices on one folder", () => {
  it("passes changes along a phone, another phone and a computer", async () => {
    const folder = makeFolder();
    const devices = [1, 2, 3].map(() => makeDevice({ transactions: [coffee] }));
    const engines = devices.map(
      (device) => startSync(device, folder, "same words").engine,
    );
    for (const engine of engines) await engine.syncNow();
    const [iphone, android, windows] = devices;

    iphone.edit((b) => ({ transactions: [...b.transactions, rent] }));
    await engines[0].syncNow();
    // Android fetches it, adds its own, and the computer gets both.
    await engines[1].syncNow();
    android.edit((b) => ({ transactions: [...b.transactions, salary] }));
    await engines[1].syncNow();
    await engines[2].syncNow();
    expect(windows.books.transactions).toEqual([coffee, rent, salary]);

    // And back again: a removal on the computer reaches both phones.
    windows.edit((b) => ({
      transactions: b.transactions.filter((t) => t.id !== coffee.id),
    }));
    await engines[2].syncNow();
    await engines[0].syncNow();
    await engines[1].syncNow();
    for (const device of devices) {
      expect(device.books.transactions).toEqual([rent, salary]);
    }
    for (const engine of engines) {
      expect(engine.getStatus().state).toBe("idle");
    }
    expect([...folder.files.keys()]).toEqual([SYNC_FILE_NAME]);
  });
});
