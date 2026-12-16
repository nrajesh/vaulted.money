import { registerPlugin } from "@capacitor/core";

/*
 * The in-repo iOS plugin that reads and writes files in a folder the person
 * picked (iCloud Drive and other providers). iOS lets an app into such a
 * folder only while it holds the folder's saved bookmark open, which the
 * standard Filesystem plugin never does. The Swift side is
 * `ios/App/App/VaultedFolderPlugin.swift` (keep the two in step). There is no
 * web or Android implementation: only call it on iOS.
 */

export interface VaultedFolderPlugin {
  write(options: {
    bookmark: string;
    name: string;
    content: string;
  }): Promise<void>;
  read(options: { bookmark: string; name: string }): Promise<{
    content: string;
  }>;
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
