import { savedLocationMessage } from "@/utils/savedLocation";
import { DataProvider, type TidyUpResult } from "@/types/dataProvider";
import { decryptData, encryptData } from "./crypto";
import {
  buildBackupArchive,
  isZip,
  readBackupArchive,
  zipFromDecryptedPlaintext,
  zipToEncryptablePlaintext,
  type BackupAttachment,
} from "./attachments/backupArchive";
import { sha256Hex } from "./attachments/hash";
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { shareAndSayWhere } from "./shareSaved";
import { bytesToBase64 } from "./bytesToBase64";
import { SafetyBackupFailedError, withSafetyBackup } from "./safetyBackup";

/**
 * Save content to a file, using File System Access API if available,
 * falling back to legacy download. Bytes are saved as they are (a zip).
 *
 * On a phone this also says where the file went, under `savedTitle` when
 * given, so the caller must not show a message of its own there.
 */
export const saveFile = async (
  filename: string,
  content: string | Uint8Array,
  description: string,
  savedTitle?: string,
): Promise<boolean> => {
  const isText = typeof content === "string";
  try {
    // Native Mobile Save Route (Bypasses Blob URLs)
    if (Capacitor.isNativePlatform()) {
      const written = await Filesystem.writeFile({
        path: filename,
        data: isText ? content : bytesToBase64(content),
        directory: Directory.Documents,
        // Without an encoding the data is read as base64.
        ...(isText ? { encoding: Encoding.UTF8 } : {}),
      });
      await shareAndSayWhere(
        written?.uri,
        savedLocationMessage(filename),
        savedTitle,
      );
      return true;
    }

    // Try File System Access API first (Chrome/Edge/Desktop)
    // @ts-expect-error - showSaveFilePicker is not yet in all TS definitions
    if (window.showSaveFilePicker) {
      // @ts-expect-error - showSaveFilePicker types
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: description,
            accept: isText
              ? {
                  "application/json": [".json", ".lock"],
                  "text/csv": [".csv"],
                }
              : { "application/zip": [".zip"] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return true;
    }
    throw new Error("File System Access API not supported");
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Save cancelled by user", { cause: err });
    }

    // Fallback to classic download
    const element = document.createElement("a");

    // Use application/octet-stream to force download in stubborn browsers (like Safari)
    // instead of opening the JSON in a tab.
    const mimeType = filename.endsWith(".csv")
      ? "text/csv;charset=utf-8"
      : "application/octet-stream";

    const BOM = filename.endsWith(".csv") ? "\uFEFF" : "";
    const file = new Blob(
      [isText ? BOM + content : (content as Uint8Array<ArrayBuffer>)],
      { type: mimeType },
    );
    const url = URL.createObjectURL(file);

    element.href = url;
    element.download = filename;
    element.style.display = "none";
    document.body.appendChild(element);

    element.click();

    // Cleanup with a small delay to ensure the click is registered
    setTimeout(() => {
      document.body.removeChild(element);
      URL.revokeObjectURL(url);
    }, 100);

    return false; // Indicates fallback was used
  }
};

/**
 * Version of the backup and sync file layout. Bump it only when an older app
 * would lose data by reading a newer file; continuity sync refuses files with
 * a higher number instead of overwriting them. 10: attached bills moved to
 * the `bills/` subfolder, which an older app does not look in.
 */
export const SYNC_SCHEMA_VERSION = 10;

/**
 * Generate a full backup object (all ledgers)
 * Wrapped in a SyncPayloadEnvelope for cross-device compatibility version checking.
 */
export const generateBackupData = async (dataProvider: DataProvider) => {
  const rawData = await dataProvider.exportData();
  return {
    appVersion: __APP_VERSION__,
    schemaVersion: SYNC_SCHEMA_VERSION,
    exportTimestamp: new Date().toISOString(),
    data: rawData,
  };
};

/**
 * A full backup as a file to save (spec 036). Without attached bills it is the
 * usual JSON; with bills it is a zip (backup.json, manifest.json and the
 * files). With a password both become the usual encrypted text file, the zip
 * carried inside, so `.lock` files and scheduled backups stay text. `bills`
 * is how many bills the file holds.
 */
export const buildBackupFile = async (
  dataProvider: DataProvider,
  options: { password?: string; pretty?: boolean } = {},
): Promise<{
  content: string | Uint8Array;
  extension: string;
  bills: number;
}> => {
  const envelope = await generateBackupData(dataProvider);
  const bills = await dataProvider.exportAttachments();
  if (bills.length === 0) {
    const json = JSON.stringify(envelope, null, options.pretty ? 2 : undefined);
    return options.password
      ? {
          content: await encryptData(json, options.password),
          extension: "lock",
          bills: 0,
        }
      : { content: json, extension: "json", bills: 0 };
  }
  const withHashes: BackupAttachment[] = [];
  for (const bill of bills) {
    withHashes.push({ ...bill, data_sha256: await sha256Hex(bill.data) });
  }
  const zip = buildBackupArchive(envelope, withHashes);
  return options.password
    ? {
        content: await encryptData(
          zipToEncryptablePlaintext(zip),
          options.password,
        ),
        extension: "lock",
        bills: bills.length,
      }
    : { content: zip, extension: "zip", bills: bills.length };
};

/**
 * Backups (from the app and from the Local API) wrap the data in a
 * `{ appVersion, schemaVersion, exportTimestamp, data }` envelope, while
 * `importData` expects the bare data. Returns the inner data for an envelope
 * and the input unchanged otherwise (legacy backups have no envelope).
 */
export const unwrapBackupEnvelope = (parsed: unknown): unknown => {
  const candidate = parsed as { appVersion?: unknown; data?: unknown } | null;
  return candidate && candidate.appVersion && candidate.data
    ? candidate.data
    : parsed;
};

/**
 * Process import of a backup file string.
 * Detects encryption and returns necessary next steps or success.
 */
export type ImportResult =
  | { type: "success" }
  | { type: "encrypted"; content: string }
  | { type: "warning"; message: string; dataToImport: unknown } // Added warning type for version mismatch
  | { type: "error"; message: string };

/** Options for restoring a backup file. */
export interface RestoreFileOptions {
  /** The person agreed to restore even though no safety copy could be made. */
  continueWithoutCopy?: boolean;
}

/**
 * Restoring a file replaces everything, so a safety copy of the current data
 * is required first. When it cannot be made this throws
 * `SafetyBackupFailedError` (it is not turned into an error result) so the
 * screen can ask the person whether to go on without one.
 */
export const restoreWithSafetyCopy = async (
  dataProvider: DataProvider,
  data: unknown,
  options: RestoreFileOptions,
) => {
  await withSafetyBackup(
    dataProvider,
    {
      reason: "restore_file",
      required: true,
      continueWithoutCopy: options.continueWithoutCopy,
    },
    async () => {
      await dataProvider.importData(data);
      // The restored data may not match the history of bulk actions.
      await dataProvider.clearChangeRuns();
    },
  );
};

export type ReadBackupResult =
  | { type: "encrypted" }
  | {
      type: "ready";
      data: unknown;
      ledgerCount: number;
      /** False for a single-ledger file, which cannot replace everything. */
      canReset: boolean;
      versionMismatch: boolean;
      /** Bills from a zip backup (none for a JSON one). */
      attachments: BackupAttachment[];
      /** Bills the zip lists whose file is missing, renamed or damaged. */
      attachmentsNotFound: number;
    }
  | { type: "error"; message: string };

/**
 * Reads a backup file (JSON, zip with bills, or encrypted) without writing
 * anything. Pass the file's bytes or its text.
 */
export const readBackup = async (
  file: string | Uint8Array,
  password?: string,
): Promise<ReadBackupResult> => {
  try {
    let archive: Awaited<ReturnType<typeof readBackupArchive>> | null = null;
    let content: string;
    if (typeof file !== "string" && isZip(file)) {
      archive = await readBackupArchive(file);
      content = archive.backupText;
    } else {
      content =
        typeof file === "string" ? file : new TextDecoder().decode(file);
      // A backup with bills saved to a folder, which takes text only.
      const zip = zipFromDecryptedPlaintext(content);
      if (zip) {
        archive = await readBackupArchive(zip);
        content = archive.backupText;
      }
    }
    let parsed = JSON.parse(content);
    if (parsed?.ciphertext && parsed.iv && parsed.salt) {
      if (!password) return { type: "encrypted" };
      const plaintext = await decryptData(content, password);
      const zip = zipFromDecryptedPlaintext(plaintext);
      if (zip) {
        archive = await readBackupArchive(zip);
        parsed = JSON.parse(archive.backupText);
      } else {
        parsed = JSON.parse(plaintext);
      }
    }
    const data = unwrapBackupEnvelope(parsed) as {
      transactions?: unknown;
      ledgers?: unknown[];
    } | null;
    if (!Array.isArray(data?.transactions)) {
      return { type: "error", message: "Invalid data format" };
    }
    return {
      type: "ready",
      data,
      // A single-ledger file lists no ledgers.
      ledgerCount: data.ledgers?.length || 1,
      canReset: !!data.ledgers?.length,
      versionMismatch:
        data !== parsed &&
        (parsed.appVersion !== __APP_VERSION__ ||
          parsed.schemaVersion !== SYNC_SCHEMA_VERSION),
      attachments: archive?.attachments ?? [],
      attachmentsNotFound: archive?.notFound ?? 0,
    };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Invalid file format";
    return { type: "error", message };
  }
};

/** Records whose ledger is missing from a file that lists ledgers. */
export const countOrphans = (data: unknown): number => {
  const { ledgers, ...tables } = (data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(ledgers) || ledgers.length === 0) return 0;
  const ids = new Set(ledgers.map((l: { id?: string }) => l.id));
  return ["transactions", "scheduled_transactions", "budgets"]
    .flatMap((name) => (tables[name] ?? []) as { user_id?: string }[])
    .filter((row) => row.user_id && !ids.has(row.user_id)).length;
};

/**
 * Imports already-read backup data. By default its ledgers are added beside
 * the existing ones; `reset` replaces everything, as a restore, and needs a
 * safety copy. `removeUnused` tidies the ledgers that came from the file.
 */
export const importBackup = async (
  data: unknown,
  dataProvider: DataProvider,
  options: {
    reset: boolean;
    removeUnused: boolean;
    continueWithoutCopy?: boolean;
  },
  /** Bills from a zip backup, put back after the data (spec 036). */
  bills: { attachments: BackupAttachment[]; notFound: number } = {
    attachments: [],
    notFound: 0,
  },
): Promise<{
  added: { id: string; name: string }[];
  /** Bills put back, and bills skipped because a file or transaction was missing. */
  attachments: { restored: number; not_found: number };
  tidied: TidyUpResult[];
  /** False when "add" went ahead without a safety copy. */
  backedUp: boolean;
  /** Records left out because the file does not hold their ledger. */
  orphaned: number;
  /** The data was imported, but the tidy-up after it did not finish. */
  tidyFailed: boolean;
}> => {
  let backedUp = true;
  let added: { id: string; name: string }[] = [];
  let importedIds: string[];
  const report = { restored: 0, not_found: 0 };
  if (options.reset) {
    await restoreWithSafetyCopy(dataProvider, data, options);
    importedIds = (await dataProvider.getLedgers()).map((l) => l.id);
    if (bills.attachments.length > 0) {
      Object.assign(
        report,
        await dataProvider.restoreAttachments(bills.attachments),
      );
    }
  } else {
    ({ result: added, backedUp } = await withSafetyBackup(
      dataProvider,
      { reason: "restore_file" },
      () =>
        dataProvider.addLedgersFromBackup(data, {
          attachments: bills.attachments,
          report,
        }),
    ));
    importedIds = added.map((l) => l.id);
  }
  report.not_found += bills.notFound;

  const tidied: TidyUpResult[] = [];
  let tidyFailed = false;
  if (options.removeUnused) {
    try {
      for (const id of importedIds) {
        tidied.push(await dataProvider.removeUnusedEntities(id));
      }
    } catch (error) {
      console.error("Tidy-up failed", error);
      tidyFailed = true;
    }
  }
  return {
    added,
    attachments: report,
    tidied,
    backedUp,
    tidyFailed,
    orphaned: options.reset ? 0 : countOrphans(data),
  };
};

export const processImport = async (
  content: string,
  dataProvider: DataProvider,
  options: RestoreFileOptions = {},
): Promise<ImportResult> => {
  try {
    const parsed = JSON.parse(content);
    if (parsed.ciphertext && parsed.iv && parsed.salt) {
      return { type: "encrypted", content: content };
    } else {
      let dataToImport = parsed;
      if (parsed.appVersion && parsed.schemaVersion && parsed.data) {
        // This is a SyncPayloadEnvelope
        dataToImport = parsed.data;
        const currentVersion = __APP_VERSION__;
        if (
          parsed.appVersion !== currentVersion ||
          parsed.schemaVersion !== SYNC_SCHEMA_VERSION
        ) {
          return {
            type: "warning",
            message: `The imported data is from an incompatible version (App: ${parsed.appVersion}, Schema: ${parsed.schemaVersion}). Importing this data may cause corruption. Do you want to proceed?`,
            dataToImport: dataToImport,
          };
        }
      }

      await restoreWithSafetyCopy(dataProvider, dataToImport, options);
      return { type: "success" };
    }
  } catch (e: unknown) {
    if (e instanceof SafetyBackupFailedError) throw e;
    const message = e instanceof Error ? e.message : "Invalid file format";
    return { type: "error", message };
  }
};

/**
 * Decrypt and import data
 */
export const processEncryptedImport = async (
  content: string,
  password: string,
  dataProvider: DataProvider,
  options: RestoreFileOptions = {},
): Promise<ImportResult> => {
  try {
    const plaintext = await decryptData(content, password);
    const zip = zipFromDecryptedPlaintext(plaintext);
    const archive = zip ? await readBackupArchive(zip) : null;
    const data = unwrapBackupEnvelope(
      JSON.parse(archive ? archive.backupText : plaintext),
    );
    await restoreWithSafetyCopy(dataProvider, data, options);
    if (archive) await dataProvider.restoreAttachments(archive.attachments);
    return { type: "success" };
  } catch (e: unknown) {
    if (e instanceof SafetyBackupFailedError) throw e;
    const message = e instanceof Error ? e.message : "Decryption failed";
    return { type: "error", message };
  }
};
