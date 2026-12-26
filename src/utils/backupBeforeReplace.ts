import { Capacitor } from "@capacitor/core";
import { get, set } from "idb-keyval";
import type { DataProvider } from "@/types/dataProvider";
import { zipToEncryptablePlaintext } from "@/utils/attachments/backupArchive";
import { buildBackupFile } from "./backupUtils";
import { isElectron } from "./electron";
import { checkSyncPermission, writeSyncFile } from "./fs-adapter";

/**
 * A full backup file, saved in the person's own folder right before something
 * replaces or erases all books (demo data, a reset, an import that replaces
 * everything).
 *
 * The automatic safety copies are not enough for these: they live inside the
 * app, so they go when the app is removed, and they hold no attached bills,
 * which the wipe deletes. The file has both.
 */

/** The folder picked for these files. Not in the app's database: a reset deletes that. */
const FOLDER_KEY = "vaultedmoney_backup_folder";

/** Firefox and Safari cannot save to a folder; the apps and Chrome can. */
export const canPickFolder = () =>
  Capacitor.isNativePlatform() ||
  isElectron() ||
  "showDirectoryPicker" in window;

export interface BackupTarget {
  folder: unknown;
  /** Set for the folder of a scheduled backup: its files are encrypted. */
  password?: string;
}

export const rememberBackupFolder = (folder: unknown) =>
  set(FOLDER_KEY, folder);

/** Where to save without asking, or null when the person must choose first. */
export const findBackupTarget = async (
  dataProvider: DataProvider,
): Promise<BackupTarget | null> => {
  const usable = async (folder: unknown) => {
    if (!folder) return false;
    // Phones keep the right to a picked folder with its address. Android's
    // general storage permission says nothing about it (new versions always
    // refuse it), so a folder that is gone shows when writing fails.
    if (Capacitor.isNativePlatform()) return true;
    try {
      return await checkSyncPermission(folder);
    } catch {
      return false;
    }
  };
  const chosen = await get(FOLDER_KEY).catch(() => undefined);
  if (await usable(chosen)) return { folder: chosen };
  for (const config of await dataProvider.getBackupConfigs()) {
    const folder = config.path || config.directoryHandle;
    if (!config.isActive || !config.encrypted || !config.passwordHash) continue;
    if (await usable(folder)) return { folder, password: config.passwordHash };
  }
  return null;
};

/** Writes the file and returns its name. Throws when it could not be written. */
export const saveBackupFile = async (
  dataProvider: DataProvider,
  { folder, password }: BackupTarget,
  now = new Date(),
): Promise<string> => {
  const { content } = await buildBackupFile(dataProvider, { password });
  const stamp = now.toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const name = `vaulted_money_before_change_${stamp}.${password ? "lock" : "json"}`;
  await writeSyncFile(
    folder,
    name,
    // Folders take text only, so a zip (books with bills) goes in as text;
    // `readBackup` knows it.
    typeof content === "string" ? content : zipToEncryptablePlaintext(content),
  );
  return name;
};
