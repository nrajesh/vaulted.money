import * as path from "path";

/** The name people see in the tray, the menus and the window title. */
export const APP_DISPLAY_NAME = "Vaulted Money";

/**
 * Until 2.3.2 package.json's "name" was the template's `vite_react_shadcn_ts`,
 * and Electron named the data folder after it (%APPDATA% on Windows,
 * ~/Library/Application Support on a Mac, ~/.config on Linux). The folder is
 * now "Vaulted Money"; this is the old one, moved on first start.
 */
export const LEGACY_DATA_FOLDER_NAME = "vite_react_shadcn_ts";

export interface DataFolderOptions {
  /** app.getPath("appData") */
  appData: string;
  /** process.windowsStore: the Microsoft Store (MSIX) version. */
  windowsStore: boolean;
  exists: (folder: string) => boolean;
  rename: (from: string, to: string) => void;
}

/**
 * Which folder to keep the app's data in, moving the old folder to the new
 * name the first time a version with the new name starts.
 *
 * - The new folder exists: use it.
 * - Only the old one exists: rename it, so the ledgers, settings and Local API
 *   token come along. If the rename fails (another copy of the app has files
 *   open, say), keep using the old folder; the move is tried again next time.
 * - The Store version never moves it: Windows shares an AppData folder the
 *   .exe made with the Store version, and whether a rename inside that
 *   sandbox reaches the real folder is not checked, so it reads the old
 *   folder in place until the .exe moves it.
 */
export function chooseDataFolder({
  appData,
  windowsStore,
  exists,
  rename,
}: DataFolderOptions): string {
  const current = path.join(appData, APP_DISPLAY_NAME);
  const legacy = path.join(appData, LEGACY_DATA_FOLDER_NAME);
  if (exists(current) || !exists(legacy)) return current;
  if (windowsStore) return legacy;
  try {
    rename(legacy, current);
    return current;
  } catch {
    return legacy;
  }
}
