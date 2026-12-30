import type { AttachmentInfo, DataProvider } from "@/types/dataProvider";
import { isValidInfo } from "./attachments/backupArchive";
import { sha256Hex } from "./attachments/hash";
import {
  getSecret,
  setSecret,
  SYNC_PASSPHRASE_SECRET,
} from "@/lib/secureSecrets";
import { decryptData, encryptData } from "./crypto";
import { generateBackupData, SYNC_SCHEMA_VERSION } from "./backupUtils";
import { deleteSyncBillFile, readSyncFile, writeSyncFile } from "./fs-adapter";
import type { SyncSubfolder } from "./syncSubfolders";
import { makeSafetyBackup } from "./safetyBackup";

/**
 * Cross-device continuity through a folder the person chooses (one that
 * iCloud Drive, Google Drive, Dropbox or Nextcloud keeps in step between
 * devices). The cloud service only ever moves a file; it never runs code and,
 * with a sync passphrase, cannot read the file either.
 *
 * How two copies are reconciled
 * -----------------------------
 * Each device remembers a fingerprint (SHA-256) of the books as they were at
 * its last successful sync. On every sync it compares three fingerprints:
 *
 *   local  = the books on this device now
 *   file   = the books in the sync folder now
 *   last   = the books when this device last synced
 *
 * - local == file                → already in step.
 * - no file yet                  → write this device's books.
 * - local == last (file moved)   → only the other device changed: load the file.
 * - file == last (local moved)   → only this device changed: write the file.
 * - all three differ             → both changed. Nothing is overwritten; the
 *                                   person chooses which copy to keep, and the
 *                                   other copy is saved next to it as
 *                                   `ledger-conflict-<time>.json`.
 *
 * Importing a backup with "Reset current data" is the one exception: the person
 * has just said these books replace the others, so they win over the folder's
 * without a question. The folder's copy is still kept aside as above
 * (`booksReplaced`).
 *
 * This replaces the old behaviour of loading the file on every start, which
 * silently threw away any change this device had not yet written out.
 *
 * Only the books are compared (ledgers, accounts, payees, categories,
 * transactions, schedules, budgets). Settings that ride along in the file
 * (theme, currencies, AI providers) and the "last opened" time of a ledger do
 * not count as a change, so opening the app on two devices never conflicts.
 *
 * Attached bills (spec 036)
 * -------------------------
 * `ledger.json` lists the bills (details only, under `data.attachments`), so
 * adding or removing one changes the fingerprint. Each bill's bytes travel in
 * a file of its own, `vm-bill-<id>.json` (encrypted with the passphrase like
 * the sync file), kept in the `bills/` subfolder beside `ledger.json` and
 * written once and never rewritten: a replaced bill gets a new
 * id. Cloud folders deliver files in any order, so a bill whose file has not
 * arrived is "not here yet", never "deleted": its details are kept and the
 * file is fetched on a later sync. Only a list without the bill removes it.
 * A file from an app before bills (no `attachments` list) removes nothing.
 * Folders made before the subfolder hold their bill files beside `ledger.json`:
 * a bill is read from `bills/` first and then from there, and every new write
 * goes to `bills/` (the old copy is left alone).
 *
 * The file of a removed or replaced bill is deleted from the folder
 * `KEEP_OLD_BILLS_DAYS` after this device first saw, in a finished sync, that
 * no transaction has it. The wait leaves time to undo a mistake and for other
 * devices to catch up. Only bills this device itself wrote or fetched are
 * deleted: a file it does not know may belong to a device whose `ledger.json`
 * has not arrived yet.
 */

export const SYNC_FILE_NAME = "ledger.json";

const COMPARED_TABLES = [
  "ledgers",
  "accounts",
  "vendors",
  "categories",
  "sub_categories",
  "transactions",
  "scheduled_transactions",
  "budgets",
] as const;

/** Bills are compared only when there are some, so books without bills
 * keep the fingerprint they had before bills existed. */
const ATTACHMENTS_TABLE = "attachments";

/** Fields that change just by using the app, not by editing the books. */
const IGNORED_FIELDS = new Set(["last_accessed"]);

/**
 * JSON with object keys sorted and ignored fields dropped, so the same books
 * give the same text on every device whatever order the database stored the
 * fields in.
 */
export const canonicalJson = (value: unknown): string => {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item ?? null)).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((key) => record[key] !== undefined && !IGNORED_FIELDS.has(key))
    .sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
    .join(",")}}`;
};

const sortById = (rows: unknown[]): unknown[] =>
  [...rows].sort((a, b) => {
    const idA = String((a as { id?: unknown })?.id ?? "");
    const idB = String((b as { id?: unknown })?.id ?? "");
    return idA < idB ? -1 : idA > idB ? 1 : 0;
  });

/** SHA-256 of the books in an export (settings and timestamps left out). */
export const fingerprintBooks = async (data: unknown): Promise<string> => {
  const source = (data ?? {}) as Record<string, unknown>;
  const books: Record<string, unknown> = {};
  for (const table of COMPARED_TABLES) {
    const rows = source[table];
    books[table] = Array.isArray(rows) ? sortById(rows) : [];
  }
  const bills = source[ATTACHMENTS_TABLE];
  if (Array.isArray(bills) && bills.length > 0) {
    books[ATTACHMENTS_TABLE] = sortById(bills);
  }
  const bytes = new TextEncoder().encode(canonicalJson(books));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

export type SyncDecision = "in-sync" | "push" | "pull" | "conflict";

/** The three-way comparison described at the top of this file. */
export const decideSync = ({
  localHash,
  fileHash,
  lastHash,
}: {
  localHash: string;
  fileHash: string | null;
  lastHash: string | null;
}): SyncDecision => {
  if (fileHash === null) return "push";
  if (localHash === fileHash) return "in-sync";
  if (lastHash !== null && localHash === lastHash) return "pull";
  if (lastHash !== null && fileHash === lastHash) return "push";
  return "conflict";
};

export type DecodedSyncFile =
  | { kind: "missing" }
  | { kind: "locked" }
  | { kind: "wrong-passphrase" }
  | { kind: "newer-version"; schemaVersion: number }
  | { kind: "unreadable"; message: string }
  | {
      kind: "ok";
      data: unknown;
      usedPassphrase: string | null;
      /** When the file was written, if it says so. */
      savedAt?: string;
    };

const isEncryptedPackage = (parsed: unknown) => {
  const candidate = parsed as Record<string, unknown> | null;
  return Boolean(
    candidate && candidate.ciphertext && candidate.iv && candidate.salt,
  );
};

/**
 * Reads the text of a sync file. Accepts the plain envelope written before
 * sync passphrases existed, the encrypted envelope, and bare legacy data.
 * Tries each passphrase given (the current one, then the one it replaced).
 */
export const decodeSyncFile = async (
  content: string | null,
  passphrases: Array<string | null>,
): Promise<DecodedSyncFile> => {
  if (content === null || content.trim() === "") return { kind: "missing" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return { kind: "unreadable", message: "The sync file is not valid JSON." };
  }

  // The passphrase that opened the file (null for a plain file).
  let usedPassphrase: string | null = null;
  if (isEncryptedPackage(parsed)) {
    const candidates = [
      ...new Set(passphrases.filter((p): p is string => Boolean(p))),
    ];
    if (candidates.length === 0) return { kind: "locked" };
    let opened = false;
    for (const candidate of candidates) {
      try {
        parsed = JSON.parse(await decryptData(content, candidate));
        usedPassphrase = candidate;
        opened = true;
        break;
      } catch {
        // Try the next one.
      }
    }
    if (!opened) return { kind: "wrong-passphrase" };
  }

  const envelope = parsed as {
    appVersion?: unknown;
    schemaVersion?: unknown;
    exportTimestamp?: unknown;
    data?: unknown;
  };
  if (envelope && envelope.appVersion && envelope.data) {
    const schemaVersion = Number(envelope.schemaVersion);
    // A newer app may store things this one does not know about; loading it
    // would drop them, and writing back would delete them on the other device.
    if (Number.isFinite(schemaVersion) && schemaVersion > SYNC_SCHEMA_VERSION) {
      return { kind: "newer-version", schemaVersion };
    }
    return {
      kind: "ok",
      data: envelope.data,
      usedPassphrase,
      ...(typeof envelope.exportTimestamp === "string" && {
        savedAt: envelope.exportTimestamp,
      }),
    };
  }
  const bare = parsed as { transactions?: unknown } | null;
  if (bare && Array.isArray(bare.transactions)) {
    return { kind: "ok", data: bare, usedPassphrase };
  }
  return {
    kind: "unreadable",
    message: "The sync file does not contain Vaulted Money data.",
  };
};

/** Text for a sync file: the backup envelope, encrypted when there is a passphrase. */
export const encodeSyncFile = async (
  envelope: unknown,
  passphrase: string | null,
): Promise<string> => {
  const json = JSON.stringify(envelope, null, 2);
  return passphrase ? encryptData(json, passphrase) : json;
};

export const billFileName = (id: string) => `vm-bill-${id}.json`;

/** Where bill files live, inside the sync folder. */
export const BILLS_SUBFOLDER: SyncSubfolder = "bills";

const toBase64 = (bytes: Uint8Array) => {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
};

/** Text of a bill file: its bytes as base64 with a hash, encrypted with a passphrase. */
export const encodeBillFile = async (
  id: string,
  data: ArrayBuffer,
  passphrase: string | null,
): Promise<string> => {
  const json = JSON.stringify({
    version: 1,
    id,
    data_sha256: await sha256Hex(data),
    data: toBase64(new Uint8Array(data)),
  });
  return passphrase ? encryptData(json, passphrase) : json;
};

/**
 * Bytes from a bill file, or null when it cannot be used: damaged, for
 * another bill, locked with a passphrase this device does not have, or plain
 * while a passphrase is set (anyone with the folder could have dropped it).
 */
export const decodeBillFile = async (
  content: string,
  id: string,
  passphrases: Array<string | null>,
): Promise<ArrayBuffer | null> => {
  try {
    let parsed = JSON.parse(content);
    const candidates = passphrases.filter((p): p is string => Boolean(p));
    if (isEncryptedPackage(parsed)) {
      parsed = null;
      for (const candidate of new Set(candidates)) {
        try {
          parsed = JSON.parse(await decryptData(content, candidate));
          break;
        } catch {
          // Try the next one.
        }
      }
      if (!parsed) return null;
    } else if (passphrases[0]) {
      return null;
    }
    if (parsed?.id !== id || typeof parsed.data !== "string") return null;
    const binary = atob(parsed.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const data = bytes.buffer as ArrayBuffer;
    if ((await sha256Hex(data)) !== parsed.data_sha256) return null;
    return data;
  } catch {
    return null;
  }
};

/** The bill list in a sync file, or null for a file from before bills. */
const billList = (data: unknown): AttachmentInfo[] | null => {
  const list = (data as Record<string, unknown> | null)?.[ATTACHMENTS_TABLE];
  if (!Array.isArray(list)) return null;
  return list.filter((info) => isValidInfo(info as AttachmentInfo));
};

const isMissingFileError = (error: unknown) => {
  if (error instanceof Error && error.name === "NotFoundError") return true;
  const message = error instanceof Error ? error.message : String(error);
  return /ENOENT|does not exist|not found|no such file/i.test(message);
};

/** `ledger-conflict-2026-11-21-1530.json`, in local time. */
export const conflictFileName = (now: Date) => {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `ledger-conflict-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate(),
  )}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.json`;
};

const hasNoBooks = (data: unknown) => {
  const books = data as { ledgers?: unknown[]; transactions?: unknown[] };
  return !books.ledgers?.length && !books.transactions?.length;
};

/** What a copy holds, so the person can tell two copies apart. */
export interface CopySummary {
  ledgers: number;
  transactions: number;
  savedAt?: string;
}

const summarise = (data: unknown, savedAt?: string): CopySummary => {
  const books = data as { ledgers?: unknown[]; transactions?: unknown[] };
  return {
    ledgers: books.ledgers?.length ?? 0,
    transactions: books.transactions?.length ?? 0,
    savedAt,
  };
};

// --- The engine -----------------------------------------------------------

export type SyncStatus =
  | { state: "off" }
  | { state: "idle"; lastSyncedAt: number | null }
  | { state: "syncing"; loading: boolean }
  | { state: "locked" }
  | { state: "wrong-passphrase" }
  | { state: "unprotected-file" }
  | { state: "newer-version" }
  | {
      state: "conflict";
      conflictFile: string;
      /** This device never synced with this folder, so nothing "changed since". */
      firstSync: boolean;
      device: CopySummary;
      folder: CopySummary;
    }
  | { state: "error"; message: string };

export type ConflictChoice = "this-device" | "sync-folder";

export interface SyncFileIO {
  read: (
    folder: unknown,
    name: string,
    subfolder?: SyncSubfolder,
  ) => Promise<string>;
  write: (
    folder: unknown,
    name: string,
    content: string,
    subfolder?: SyncSubfolder,
  ) => Promise<void>;
  /** Deletes one bill file; one that is already gone is fine. */
  deleteBill?: (
    folder: unknown,
    name: string,
    subfolder?: SyncSubfolder,
  ) => Promise<void>;
}

export interface SyncSettings {
  dataProvider: DataProvider;
  folder: unknown;
  passphrase: string | null;
  /** Called after the books were replaced from the sync file. */
  onLoaded: () => Promise<void> | void;
  /** Called when another device's books have just replaced this device's. */
  onReplaced?: () => void;
  /** Called when no safety copy could be made before loading the sync file. */
  onSafetyCopyFailed?: () => void;
}

export interface SyncMemory {
  getLastHash: () => string | null;
  setLastHash: (hash: string | null) => void;
  /** Set from an import that replaced all books until they are in the folder. */
  getBooksReplaced?: () => boolean;
  setBooksReplaced?: (replaced: boolean) => void;
  /** Ids of bills whose file this device knows is in the folder. */
  getBillsInFolder?: () => string[];
  setBillsInFolder?: (ids: string[]) => void;
  /**
   * Every bill this device wrote to or fetched from the folder, with the time
   * it was first seen to be removed (0 while a transaction still has it).
   */
  getBillsSeen?: () => Record<string, number>;
  setBillsSeen?: (seen: Record<string, number>) => void;
  /** When this device first found the file of a removed bill old enough to delete. */
  getBillsDue?: () => Record<string, number>;
  setBillsDue?: (due: Record<string, number>) => void;
  /** Bills this device brought back; their files are checked, oldest check first. */
  getBillsReturned?: () => string[];
  setBillsReturned?: (ids: string[]) => void;
}

const LAST_HASH_KEY = "vm.sync.lastHash";
const REPLACED_KEY = "vm.sync.booksReplaced";
const BILLS_KEY = "vm.sync.billsInFolder";
const BILLS_SEEN_KEY = "vm.sync.billsSeen";
const BILLS_DUE_KEY = "vm.sync.billsDue";
const BILLS_RETURNED_KEY = "vm.sync.billsReturned";

const readStoredList = (key: string): string[] => {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const readStoredTimes = (key: string): Record<string, number> => {
  try {
    const times = JSON.parse(localStorage.getItem(key) ?? "{}");
    return times && typeof times === "object" && !Array.isArray(times)
      ? times
      : {};
  } catch {
    return {};
  }
};

const store = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not remembered: files stay in the folder, or are written once more.
  }
};

/** Per-device memory of the last synced fingerprint (localStorage, guarded). */
export const localSyncMemory: SyncMemory = {
  getLastHash: () => {
    try {
      return localStorage.getItem(LAST_HASH_KEY);
    } catch {
      return null;
    }
  },
  setLastHash: (hash) => {
    try {
      if (hash) localStorage.setItem(LAST_HASH_KEY, hash);
      else localStorage.removeItem(LAST_HASH_KEY);
    } catch {
      // Not remembered; the next sync compares without it and may ask.
    }
  },
  // Stored, because the app reloads right after such an import.
  getBooksReplaced: () => {
    try {
      return localStorage.getItem(REPLACED_KEY) === "1";
    } catch {
      return false;
    }
  },
  setBooksReplaced: (replaced) => {
    try {
      if (replaced) localStorage.setItem(REPLACED_KEY, "1");
      else localStorage.removeItem(REPLACED_KEY);
    } catch {
      // Not remembered; the next sync asks which copy to keep.
    }
  },
  getBillsInFolder: () => readStoredList(BILLS_KEY),
  setBillsInFolder: (ids) => store(BILLS_KEY, ids),
  getBillsSeen: () => readStoredTimes(BILLS_SEEN_KEY),
  setBillsSeen: (seen) => store(BILLS_SEEN_KEY, seen),
  getBillsDue: () => readStoredTimes(BILLS_DUE_KEY),
  setBillsDue: (due) => store(BILLS_DUE_KEY, due),
  getBillsReturned: () => readStoredList(BILLS_RETURNED_KEY),
  setBillsReturned: (ids) => store(BILLS_RETURNED_KEY, ids),
};

/** At most this many bill files are fetched in one sync, to keep it short. */
const BILLS_PER_SYNC = 25;

/**
 * How long the app's own changes wait for the first sync. A slow or missing
 * connection must not keep a due payment from being added.
 */
const CATCH_UP_LIMIT_MS = 20_000;

/** How long the file of a removed bill stays in the folder. */
export const KEEP_OLD_BILLS_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const KEEP_OLD_BILLS_MS = KEEP_OLD_BILLS_DAYS * DAY_MS;

/** Files of returned bills checked in one sync; each check reads a photo. */
const RETURNED_PER_SYNC = 3;

// Looked up on each call, not bound once, so tests can mock the adapter.
const defaultIO: SyncFileIO = {
  read: (folder, name, subfolder) => readSyncFile(folder, name, subfolder),
  write: (folder, name, content, subfolder) =>
    writeSyncFile(folder, name, content, subfolder),
  deleteBill: (folder, name, subfolder) =>
    deleteSyncBillFile(folder, name, subfolder),
};

interface PendingConflict {
  fileData: unknown;
  fileHash: string;
}

export const createContinuitySync = ({
  io = defaultIO,
  memory = localSyncMemory,
  now = () => new Date(),
  changeDelayMs = 800,
}: {
  io?: SyncFileIO;
  memory?: SyncMemory;
  now?: () => Date;
  changeDelayMs?: number;
} = {}) => {
  let settings: SyncSettings | null = null;
  // The passphrase before the latest change, so a file it locked still opens
  // and can be written again with the new one (or without one).
  let previousPassphrase: string | null = null;
  let status: SyncStatus = { state: "off" };
  let lastSyncedAt: number | null = null;
  let conflict: PendingConflict | null = null;
  let queue: Promise<void> = Promise.resolve();
  let changeTimer: ReturnType<typeof setTimeout> | null = null;
  /*
   * Bumped whenever the folder changes, syncing stops or the last sync is
   * forgotten. A run that started under an older generation is stale: it may
   * still be waiting on the old folder's files, so it must not write, load or
   * record a "last synced" fingerprint, or the next run against the new
   * folder could mistake a different file for an earlier sync and pull it
   * over this device's books instead of asking about a conflict.
   */
  let generation = 0;
  const listeners = new Set<() => void>();
  // Pending from the app opening until the sync settings are known.
  let opening: Promise<void> | null = null;
  let settingsKnown = () => {};

  const setStatus = (next: SyncStatus) => {
    status = next;
    listeners.forEach((listener) => listener());
  };

  const writeFile = async (name: string, envelope: unknown) => {
    if (!settings) return;
    const text = await encodeSyncFile(envelope, settings.passphrase);
    await io.write(settings.folder, name, text);
  };

  // Memory of the bill files already in the folder (in-memory fallback).
  let billsFallback: string[] = [];
  const billsInFolder = () =>
    new Set(memory.getBillsInFolder?.() ?? billsFallback);
  let seenFallback: Record<string, number> = {};
  const billsSeen = () => ({ ...(memory.getBillsSeen?.() ?? seenFallback) });
  const rememberSeen = (seen: Record<string, number>) => {
    seenFallback = seen;
    memory.setBillsSeen?.(seen);
  };
  const rememberBills = (ids: Set<string>) => {
    billsFallback = [...ids];
    memory.setBillsInFolder?.([...ids]);
    const seen = billsSeen();
    for (const id of ids) seen[id] ??= 0;
    rememberSeen(seen);
  };

  let dueFallback: Record<string, number> = {};
  const billsDue = () => ({ ...(memory.getBillsDue?.() ?? dueFallback) });
  const rememberDue = (due: Record<string, number>) => {
    dueFallback = due;
    memory.setBillsDue?.(due);
  };
  let returnedFallback: string[] = [];
  const billsReturned = () => memory.getBillsReturned?.() ?? returnedFallback;
  const rememberReturned = (ids: string[]) => {
    returnedFallback = ids;
    memory.setBillsReturned?.(ids);
  };

  /**
   * Notes bills this device is putting back into the folder's list. A device
   * that saw one removed, and has not heard of its return, may still delete its
   * file, so `checkReturnedBills` watches over it. A bill attached just now was
   * never removed anywhere and needs no watching.
   */
  const noteReturnedBills = (localData: unknown, folderData: unknown) => {
    const inFolder = billList(folderData);
    if (!inFolder) return;
    const listed = new Set(inFolder.map((bill) => bill.id));
    const seen = billsSeen();
    const time = now().getTime();
    const returned = new Set(billsReturned());
    for (const bill of billList(localData) ?? []) {
      if (listed.has(bill.id)) continue;
      const age = Math.abs(time - Date.parse(bill.created_at));
      if (seen[bill.id] > 0 || !(age < DAY_MS)) returned.add(bill.id);
    }
    rememberReturned([...returned]);
  };

  /** Writes a bill file into `bills/`; a folder that refuses a subfolder gets it beside `ledger.json`. */
  const writeBillText = async (id: string, text: string) => {
    if (!settings) return;
    try {
      await io.write(settings.folder, billFileName(id), text, BILLS_SUBFOLDER);
    } catch {
      if (!settings) return;
      await io.write(settings.folder, billFileName(id), text);
    }
  };

  /** Reads a bill file from `bills/`, else from beside `ledger.json` (older folders). */
  const readBillText = async (id: string): Promise<string> => {
    if (!settings) throw new Error("Sync is not set up");
    try {
      return await io.read(settings.folder, billFileName(id), BILLS_SUBFOLDER);
    } catch {
      return await io.read(settings.folder, billFileName(id));
    }
  };

  /** This device's books, with the bill list the sync file carries. */
  const localBooks = async () => {
    if (!settings) throw new Error("Sync is not set up");
    const envelope = await generateBackupData(settings.dataProvider);
    // Always listed, even empty: an empty list removes the partner's last
    // bill, while a file with no list at all (an older app) removes none.
    const bills = await settings.dataProvider.listAttachmentInfos();
    return {
      ...envelope,
      data: {
        ...(envelope.data as Record<string, unknown>),
        [ATTACHMENTS_TABLE]: bills,
      },
    };
  };

  /**
   * Writes bill files the folder does not have yet, before `ledger.json`.
   * With `rewriteAll`, every bill is written again: the folder's copies are
   * not trusted (a passphrase was set, changed or removed, or the folder was
   * emptied), so a plain file never stays next to an encrypted ledger.
   */
  const writeBillFiles = async (isStale: () => boolean, rewriteAll = false) => {
    if (!settings) return;
    const known = rewriteAll ? new Set<string>() : billsInFolder();
    const bills = await settings.dataProvider.listAttachmentInfos();
    for (const bill of bills) {
      if (known.has(bill.id)) continue;
      const data = await settings.dataProvider.getAttachmentFile(bill.id);
      if (!data || isStale() || !settings) continue;
      await writeBillText(
        bill.id,
        await encodeBillFile(bill.id, data, settings.passphrase),
      );
      known.add(bill.id);
    }
    rememberBills(known);
  };

  /**
   * True when a bill this device has is missing from the folder. One read of
   * one bill is enough to notice a deleted `bills/` folder, and costs far
   * less than checking every file on every sync.
   */
  const billFolderEmptiedFromOutside = async () => {
    if (!settings) return false;
    const bills = await settings.dataProvider.listAttachmentInfos();
    const first = bills.find((bill) => billsInFolder().has(bill.id));
    if (!first) return false;
    try {
      await readBillText(first.id);
      return false;
    } catch {
      return true;
    }
  };

  /** Fetches bill files that have arrived since; best effort, never fails a sync. */
  const fetchMissingBills = async (isStale: () => boolean) => {
    if (!settings) return;
    const missing = (
      await settings.dataProvider.listAttachmentsWithoutFile()
    ).slice(0, BILLS_PER_SYNC);
    if (missing.length === 0) return;
    const known = billsInFolder();
    let fetched = 0;
    for (const bill of missing) {
      if (isStale() || !settings) return;
      let text: string;
      try {
        text = await readBillText(bill.id);
      } catch {
        continue; // Not here yet.
      }
      let data = await decodeBillFile(text, bill.id, [settings.passphrase]);
      /*
       * A bill written before the passphrase changed, whose bytes arrive only
       * now: open it with the old passphrase, then write it again with the
       * current one. Otherwise the folder keeps a file that only the old
       * passphrase opens, and a device joining with the new one never gets it.
       */
      let lockedWithOldPassphrase = false;
      if (!data && previousPassphrase !== settings.passphrase) {
        data = await decodeBillFile(text, bill.id, [previousPassphrase]);
        lockedWithOldPassphrase = data !== null;
      }
      if (!data || isStale() || !settings) continue;
      if (lockedWithOldPassphrase) {
        await writeBillText(
          bill.id,
          await encodeBillFile(bill.id, data, settings.passphrase),
        );
        if (isStale() || !settings) return;
      }
      if (await settings.dataProvider.putAttachmentFile(bill.id, data)) {
        known.add(bill.id);
        fetched += 1;
      }
    }
    rememberBills(known);
    if (fetched > 0) await settings?.onLoaded();
  };

  /**
   * Notes which bills are no longer in the books, and deletes the files of
   * those removed long enough ago. Runs only after a sync that ended with this
   * device and the folder agreeing. Best effort: it never fails a sync, and a
   * file that could not be deleted is tried again next time.
   */
  const clearOldBillFiles = async (isStale: () => boolean) => {
    if (!settings || !io.deleteBill) return;
    try {
      const { folder, dataProvider } = settings;
      const listed = new Set(
        (await dataProvider.listAttachmentInfos()).map((bill) => bill.id),
      );
      if (isStale()) return;
      // Files known before this device kept the times are followed from now on.
      const known = billsInFolder();
      const seen = billsSeen();
      for (const id of known) seen[id] ??= 0;
      const time = now().getTime();
      const due = billsDue();
      const old: string[] = [];
      for (const id of Object.keys(seen)) {
        if (listed.has(id)) {
          seen[id] = 0; // Still attached, or attached again.
          delete due[id];
          continue;
        }
        // No longer trusted to be there: a bill that returns is written again.
        known.delete(id);
        // A time in the future means the clock was wrong: start over.
        if (!seen[id] || seen[id] > time) {
          seen[id] = time;
          delete due[id];
        } else if (time - seen[id] >= KEEP_OLD_BILLS_MS) {
          /*
           * Not on the first sync that finds it old, but on one at least a day
           * later. After weeks away, that first sync may run before the cloud
           * service has brought the news that the bill was put back.
           */
          if (!due[id] || due[id] > time) due[id] = time;
          else if (time - due[id] >= DAY_MS) old.push(id);
        }
      }
      rememberBills(known);
      rememberSeen(seen);
      rememberDue(due);
      for (const id of old.slice(0, BILLS_PER_SYNC)) {
        if (isStale()) return;
        try {
          await io.deleteBill(folder, billFileName(id), BILLS_SUBFOLDER);
          // Folders from before the subfolder.
          await io.deleteBill(folder, billFileName(id));
        } catch (error) {
          console.warn("An old bill file could not be deleted:", error);
          continue;
        }
        if (isStale()) return;
        delete seen[id];
        delete due[id];
        rememberSeen(seen);
        rememberDue(due);
      }
    } catch (error) {
      console.warn("Old bill files were not cleared:", error);
    }
  };

  /**
   * Writes the file of a returned bill again when another device deleted it.
   * A few per sync, in turn. Best effort: it never fails a sync.
   */
  const checkReturnedBills = async (isStale: () => boolean) => {
    if (!settings) return;
    const waiting = billsReturned();
    if (waiting.length === 0) return;
    try {
      const { dataProvider, passphrase } = settings;
      const listed = new Set(
        (await dataProvider.listAttachmentInfos()).map((bill) => bill.id),
      );
      const ids = waiting.filter((id) => listed.has(id));
      const checked = ids.slice(0, RETURNED_PER_SYNC);
      for (const id of checked) {
        const data = await dataProvider.getAttachmentFile(id);
        if (isStale()) return;
        if (!data) continue;
        try {
          await readBillText(id);
        } catch {
          if (isStale()) return;
          await writeBillText(id, await encodeBillFile(id, data, passphrase));
        }
      }
      if (isStale()) return;
      rememberReturned([...ids.slice(checked.length), ...checked]);
    } catch (error) {
      console.warn("Returned bill files were not checked:", error);
    }
  };

  /** The last part of a finished sync: bills still to fetch, and old ones to clear. */
  const finishBills = async (isStale: () => boolean) => {
    await fetchMissingBills(isStale);
    await checkReturnedBills(isStale);
    await clearOldBillFiles(isStale);
  };

  const markSynced = (hash: string) => {
    memory.setLastHash(hash);
    memory.setBooksReplaced?.(false);
    lastSyncedAt = now().getTime();
    setStatus({ state: "idle", lastSyncedAt });
  };

  const load = async (
    data: unknown,
    hash: string,
    isStale: () => boolean = () => false,
    /** The books the choice to load was based on; any newer edit stops it. */
    expectedLocalHash?: string,
  ) => {
    if (!settings || isStale()) return;
    setStatus({ state: "syncing", loading: true });
    /*
     * Keep a safety copy before the file replaces this device's books, but
     * only when it would actually change them. The copy lives in its own
     * table, which is neither fingerprinted nor written to the sync file, and
     * saving it does not call `notifyChange`, so it never causes a sync write.
     * A failed copy does not block the sync (only restores and demo data
     * require one); the person is warned through `onSafetyCopyFailed`.
     */
    const localHash = await fingerprintBooks((await localBooks()).data);
    if (expectedLocalHash && localHash !== expectedLocalHash) {
      // An edit or import landed meanwhile: loading now would lose it.
      setStatus({ state: "idle", lastSyncedAt });
      return scheduleSync();
    }
    if (localHash !== hash) {
      const copy = await makeSafetyBackup(settings.dataProvider, {
        reason: "sync",
      });
      if (!copy) settings.onSafetyCopyFailed?.();
    }
    if (isStale()) return;
    await settings.dataProvider.importData(data);
    // Bills follow the file's list; a file from before bills removes none.
    const bills = billList(data);
    if (bills) await settings.dataProvider.syncAttachmentRows(bills);
    markSynced(hash);
    await settings.onLoaded();
    if (localHash !== hash) settings?.onReplaced?.();
    await finishBills(isStale);
  };

  const scheduleSync = () => {
    if (!settings) return;
    if (changeTimer) clearTimeout(changeTimer);
    changeTimer = setTimeout(() => {
      changeTimer = null;
      void enqueue(runOnce);
    }, changeDelayMs);
  };

  const readFileText = async (): Promise<string | null> => {
    if (!settings) return null;
    try {
      return await io.read(settings.folder, SYNC_FILE_NAME);
    } catch (error) {
      if (isMissingFileError(error)) return null;
      throw error;
    }
  };

  const runOnce = async () => {
    if (!settings) return;
    // An open conflict waits for the person; never decide it behind their back.
    if (conflict) return;
    const startedIn = generation;
    const isStale = () => startedIn !== generation || !settings;
    setStatus({ state: "syncing", loading: false });

    const fileText = await readFileText();
    if (isStale() || !settings) return;
    const decoded = await decodeSyncFile(fileText, [
      settings.passphrase,
      previousPassphrase,
    ]);
    if (isStale() || !settings) return;
    // In each of these cases writing would destroy a file this device cannot
    // read, so stop and tell the person instead.
    if (decoded.kind === "locked") return setStatus({ state: "locked" });
    if (decoded.kind === "wrong-passphrase")
      return setStatus({ state: "wrong-passphrase" });
    if (decoded.kind === "newer-version")
      return setStatus({ state: "newer-version" });
    if (decoded.kind === "unreadable")
      return setStatus({ state: "error", message: decoded.message });

    const localEnvelope = await localBooks();
    const localHash = await fingerprintBooks(localEnvelope.data);
    const fileHash =
      decoded.kind === "ok" ? await fingerprintBooks(decoded.data) : null;
    if (isStale() || !settings) return;
    const lastHash = memory.getLastHash();
    // A device that never synced and has no ledger or transaction has nothing
    // to lose: load the folder's copy instead of asking which to keep.
    let decision =
      fileHash !== null && lastHash === null && hasNoBooks(localEnvelope.data)
        ? "pull"
        : decideSync({ localHash, fileHash, lastHash });
    // Books that win over the folder's may list a bill whose file has been
    // cleared from it since, so then every bill file is written again.
    let rewriteBills = false;
    if (
      decoded.kind === "ok" &&
      (decision === "conflict" || decision === "pull") &&
      memory.getBooksReplaced?.() &&
      !hasNoBooks(localEnvelope.data)
    ) {
      // The person just replaced everything here: that is the answer. The
      // folder's copy is kept aside first, so nothing is lost.
      await writeFile(conflictFileName(now()), {
        ...localEnvelope,
        data: decoded.data,
      });
      if (isStale()) return;
      decision = "push";
      rewriteBills = true;
    }

    if (decision === "in-sync") {
      // Write the file again when the passphrase was set, changed or removed.
      if (
        decoded.kind === "ok" &&
        decoded.usedPassphrase !== settings.passphrase
      ) {
        await writeBillFiles(isStale, true);
        await writeFile(SYNC_FILE_NAME, localEnvelope);
      } else if (await billFolderEmptiedFromOutside()) {
        // Nothing changed, but the bill files are gone (the `bills/` folder
        // was deleted outside the app): write them all again.
        await writeBillFiles(isStale, true);
      }
      if (isStale()) return;
      markSynced(localHash);
      return finishBills(isStale);
    }
    if (decision === "push") {
      if (decoded.kind === "ok")
        noteReturnedBills(localEnvelope.data, decoded.data);
      // Bill files first, so the list never names a file that was not written.
      // Written all again when the file is new or its passphrase differs: the
      // bill files beside it were made for another state of the folder.
      await writeBillFiles(
        isStale,
        rewriteBills ||
          decoded.kind !== "ok" ||
          decoded.usedPassphrase !== settings.passphrase,
      );
      if (isStale()) return;
      await writeFile(SYNC_FILE_NAME, localEnvelope);
      if (isStale()) return;
      markSynced(localHash);
      return finishBills(isStale);
    }
    /*
     * With a passphrase set, a plain (unencrypted) file in the folder is never
     * loaded: anyone who can write to the folder could otherwise replace this
     * device's books, AI providers and backup schedules by dropping one there.
     * Writing over it is still allowed, so a device that has just set a
     * passphrase upgrades the file (in-sync and push above).
     */
    if (
      decoded.kind === "ok" &&
      decoded.usedPassphrase === null &&
      settings.passphrase
    ) {
      return setStatus({ state: "unprotected-file" });
    }
    if (decision === "pull" && decoded.kind === "ok") {
      return load(decoded.data, fileHash as string, isStale, localHash);
    }
    if (decoded.kind === "ok") {
      conflict = {
        fileData: decoded.data,
        fileHash: fileHash as string,
      };
      setStatus({
        state: "conflict",
        conflictFile: conflictFileName(now()),
        firstSync: lastHash === null,
        device: summarise(localEnvelope.data),
        folder: summarise(decoded.data, decoded.savedAt),
      });
    }
  };

  const enqueue = (task: () => Promise<void>) => {
    queue = queue.then(task).catch((error: unknown) => {
      console.error("Continuity sync failed:", error);
      setStatus({
        state: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    });
    return queue;
  };

  return {
    /** The app is opening and its sync settings are still being read. */
    starting() {
      opening ??= new Promise((resolve) => {
        settingsKnown = resolve;
      });
    },

    /**
     * Resolves once other devices' changes are in, or at once with sync off.
     * Whatever the app changes by itself (adding a due payment) waits for this:
     * done first, it counted as an edit made here, and the person was asked
     * which copy to keep without having changed anything.
     */
    async whenCaughtUp(limitMs = CATCH_UP_LIMIT_MS) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const limit = new Promise<void>((resolve) => {
        timer = setTimeout(resolve, limitMs);
      });
      // The sync that opening the app starts is in the queue by then.
      const caughtUp = Promise.resolve(opening).then(() => queue);
      await Promise.race([caughtUp, limit]);
      clearTimeout(timer);
    },

    /** Starts, changes or (with null) stops syncing. */
    configure(next: SyncSettings | null) {
      settingsKnown();
      if (settings && next && settings.passphrase !== next.passphrase) {
        previousPassphrase = settings.passphrase;
        // Bill files are written again under the new passphrase.
        rememberBills(new Set());
      }
      if (!next || !settings || settings.folder !== next.folder) generation++;
      settings = next;
      if (!next) {
        conflict = null;
        if (changeTimer) clearTimeout(changeTimer);
        changeTimer = null;
        setStatus({ state: "off" });
      } else if (status.state === "off") {
        setStatus({ state: "idle", lastSyncedAt });
      }
    },

    /** Syncs now (app opened, came back to the front, or is being left). */
    syncNow() {
      if (changeTimer) clearTimeout(changeTimer);
      changeTimer = null;
      if (!settings) return Promise.resolve();
      return enqueue(runOnce);
    },

    /** Something changed here; sync shortly, once a burst of edits settles. */
    notifyChange() {
      scheduleSync();
    },

    /**
     * A backup import has just replaced all books here. They win over the
     * folder's copy, which is kept aside, instead of raising a conflict.
     * Only while syncing: with sync off, connecting later still asks.
     */
    booksReplaced() {
      if (!settings) return;
      memory.setBooksReplaced?.(true);
      if (conflict) {
        conflict = null;
        setStatus({ state: "idle", lastSyncedAt });
      }
      scheduleSync();
    },

    /**
     * Settles a conflict. The copy not chosen is written next to the sync
     * file (encrypted like it), so nothing is lost either way.
     */
    resolveConflict(choice: ConflictChoice) {
      return enqueue(async () => {
        if (!settings || !conflict || status.state !== "conflict") return;
        const pending = conflict;
        const keepAside = status.conflictFile;
        conflict = null;
        // Read this device's books again: edits made while the question was
        // open belong to the copy being kept or set aside, too.
        const localEnvelope = await localBooks();
        if (choice === "this-device") {
          await writeFile(keepAside, {
            ...localEnvelope,
            data: pending.fileData,
          });
          noteReturnedBills(localEnvelope.data, pending.fileData);
          // All of them: the folder may have cleared one kept only here.
          await writeBillFiles(() => false, true);
          await writeFile(SYNC_FILE_NAME, localEnvelope);
          markSynced(await fingerprintBooks(localEnvelope.data));
        } else {
          await writeFile(keepAside, localEnvelope);
          await load(pending.fileData, pending.fileHash);
        }
      });
    },

    /** Forget the last sync (a different folder was picked). */
    forget() {
      generation++;
      memory.setLastHash(null);
      memory.setBooksReplaced?.(false);
      rememberBills(new Set());
      // Another folder: nothing in it is known, so nothing in it is deleted.
      rememberSeen({});
      rememberDue({});
      rememberReturned([]);
      conflict = null;
      if (status.state !== "off") setStatus({ state: "idle", lastSyncedAt });
    },

    getStatus: () => status,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

export type ContinuitySync = ReturnType<typeof createContinuitySync>;

/** The one engine the app uses. */
export const continuitySync = createContinuitySync();

// --- Sync passphrase --------------------------------------------------------

const passphraseListeners = new Set<() => void>();

/**
 * The passphrase that encrypts the sync file. Kept on this device only, like
 * AI keys: it is never written into a backup or the sync file itself, and
 * every device that shares the folder needs the same one.
 */
export const getSyncPassphrase = (): string | null =>
  getSecret(SYNC_PASSPHRASE_SECRET) || null;

export const setSyncPassphrase = (passphrase: string | null) => {
  setSecret(SYNC_PASSPHRASE_SECRET, passphrase ?? "");
  passphraseListeners.forEach((listener) => listener());
};

export const subscribeSyncPassphrase = (listener: () => void) => {
  passphraseListeners.add(listener);
  return () => {
    passphraseListeners.delete(listener);
  };
};
