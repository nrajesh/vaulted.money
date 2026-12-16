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

/**
 * A picked folder is saved as one string: its address, then `#bookmark=` and
 * the base64 bookmark iOS gave us. The address alone is not enough to get back
 * in. Strings without a bookmark (older saves, Android) keep working as before.
 */
const BOOKMARK_MARKER = "#bookmark=";

export const packFolder = (path: string, bookmark?: string): string =>
  bookmark ? `${path}${BOOKMARK_MARKER}${bookmark}` : path;

export const unpackFolder = (
  stored: string,
): { path: string; bookmark?: string } => {
  const at = stored.indexOf(BOOKMARK_MARKER);
  if (at < 0) return { path: stored };
  return {
    path: stored.slice(0, at),
    bookmark: stored.slice(at + BOOKMARK_MARKER.length),
  };
};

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
