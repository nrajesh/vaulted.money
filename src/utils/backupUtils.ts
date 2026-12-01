import { DataProvider, type TidyUpResult } from "@/types/dataProvider";
import { decryptData } from "./crypto";
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { showSuccess } from "./toast";
import { SafetyBackupFailedError, withSafetyBackup } from "./safetyBackup";

/**
 * Save content to a file, using File System Access API if available,
 * falling back to legacy download.
 */
export const saveFile = async (
  filename: string,
  content: string,
  description: string,
): Promise<boolean> => {
  try {
    // Native Mobile Save Route (Bypasses Blob URLs)
    if (Capacitor.isNativePlatform()) {
      await Filesystem.writeFile({
        path: filename,
        data: content,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
      });
      showSuccess(`Saved to Documents: ${filename}`);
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
            accept: {
              "application/json": [".json", ".lock"],
              "text/csv": [".csv"],
            },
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
    const file = new Blob([BOM + content], { type: mimeType });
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
 * a higher number instead of overwriting them.
 */
export const SYNC_SCHEMA_VERSION = 8;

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
    }
  | { type: "error"; message: string };

/** Reads a backup file's text without writing anything. */
export const readBackup = async (
  content: string,
  password?: string,
): Promise<ReadBackupResult> => {
  try {
    let parsed = JSON.parse(content);
    if (parsed?.ciphertext && parsed.iv && parsed.salt) {
      if (!password) return { type: "encrypted" };
      parsed = JSON.parse(await decryptData(content, password));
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
    };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Invalid file format";
    return { type: "error", message };
  }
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
): Promise<{
  added: { id: string; name: string }[];
  tidied: TidyUpResult[];
  /** False when "add" went ahead without a safety copy. */
  backedUp: boolean;
  /** The data was imported, but the tidy-up after it did not finish. */
  tidyFailed: boolean;
}> => {
  let backedUp = true;
  let added: { id: string; name: string }[] = [];
  let importedIds: string[];
  if (options.reset) {
    await restoreWithSafetyCopy(dataProvider, data, options);
    importedIds = (await dataProvider.getLedgers()).map((l) => l.id);
  } else {
    ({ result: added, backedUp } = await withSafetyBackup(
      dataProvider,
      { reason: "restore_file" },
      () => dataProvider.addLedgersFromBackup(data),
    ));
    importedIds = added.map((l) => l.id);
  }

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
  return { added, tidied, backedUp, tidyFailed };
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
    const decryptedParams = await decryptData(content, password);
    const data = unwrapBackupEnvelope(JSON.parse(decryptedParams));
    await restoreWithSafetyCopy(dataProvider, data, options);
    return { type: "success" };
  } catch (e: unknown) {
    if (e instanceof SafetyBackupFailedError) throw e;
    const message = e instanceof Error ? e.message : "Decryption failed";
    return { type: "error", message };
  }
};
