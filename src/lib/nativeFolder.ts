import { registerPlugin } from "@capacitor/core";

/*
 * The in-repo phone plugin that reads and writes files in a folder the person
 * picked (iCloud Drive, Dropbox, Google Drive, Downloads...). Both systems let
 * an app into such a folder only through a saved "bookmark" (iOS) or a kept
 * tree address (Android), which the standard Filesystem plugin never uses. The
 * Swift and Java sides are `ios/App/App/VaultedFolderPlugin.swift` and
 * `android/app/src/main/java/com/vaultedmoney/app/VaultedFolderPlugin.java`
 * (keep the three in step). There is no web implementation.
 */

export interface VaultedFolderPlugin {
  write(options: {
    bookmark: string;
    name: string;
    content: string;
    /** One fixed subfolder name (`bills`); anything else is refused. */
    subfolder?: string;
  }): Promise<void>;
  read(options: {
    bookmark: string;
    name: string;
    subfolder?: string;
  }): Promise<{
    content: string;
  }>;
  /** Deletes an attached bill's file (`vm-bill-<id>.json`); other names are refused, a missing file is fine. */
  deleteBill(options: {
    bookmark: string;
    name: string;
    subfolder?: string;
  }): Promise<void>;
  /** Android only: keep access to the picked folder across restarts. */
  persist(options: { bookmark: string }): Promise<void>;
}

export const VaultedFolder =
  registerPlugin<VaultedFolderPlugin>("VaultedFolder");

export { packFolder, unpackFolder } from "@/utils/folderBookmark";
import { unpackFolder } from "@/utils/folderBookmark";

/**
 * What to show people for a saved folder: the folder's name for a phone
 * address (`file:///.../VaultedMoney/` becomes "VaultedMoney"), the plain path
 * for a desktop one. The bookmark is never shown.
 */
export const folderLabel = (stored: string): string => {
  const { path } = unpackFolder(stored);
  if (!/^(file|content):\/\//.test(path)) return path;
  const last =
    path
      .replace(/\/+$/, "")
      .split(/[/%]2F|\//)
      .pop() ?? "";
  try {
    return decodeURIComponent(last) || path;
  } catch {
    return last || path;
  }
};
