import * as fs from "fs";
import * as path from "path";

export function loadAuthorizedFolders(configPath: string): Set<string> {
  try {
    if (!fs.existsSync(configPath)) {
      return new Set();
    }
    const data = fs.readFileSync(configPath, "utf-8");
    const config = JSON.parse(data);
    if (Array.isArray(config.authorizedFolders)) {
      return new Set(
        config.authorizedFolders.map((f: string) => path.normalize(f)),
      );
    }
    return new Set();
  } catch (error) {
    console.error("Failed to load backup config:", error);
    return new Set();
  }
}

export function saveAuthorizedFolders(
  configPath: string,
  folders: Set<string>,
): void {
  try {
    const config = {
      authorizedFolders: Array.from(folders).map((f) => path.normalize(f)),
    };
    // Ensure directory exists
    const dir = path.dirname(configPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to save backup config:", error);
  }
}

/** The one subfolder of an authorised folder that sync may use (attached bills). */
export const SYNC_SUBFOLDER_NAMES = ["bills"];

/**
 * True when `dir` is an authorised folder, or is exactly one of the fixed sync
 * subfolders directly inside one. Anything deeper, or any other name, is
 * refused, so this never widens access beyond `<authorised>/bills`.
 */
export function isSyncDirAuthorized(
  dir: string,
  authorizedFolders: Set<string>,
): boolean {
  if (!dir) return false;
  if (isFolderAuthorized(dir, authorizedFolders)) return true;
  const normalized = path.normalize(dir);
  return (
    SYNC_SUBFOLDER_NAMES.includes(path.basename(normalized)) &&
    isFolderAuthorized(path.dirname(normalized), authorizedFolders)
  );
}

/**
 * True only for an attached bill's own file (`vm-bill-<id>.json`) in an
 * authorised folder or its `bills` subfolder: the one kind of file the page
 * may ask to delete.
 */
export function isDeletableBillFile(
  filePath: unknown,
  authorizedFolders: Set<string>,
): filePath is string {
  if (typeof filePath !== "string") return false;
  const normalized = path.normalize(filePath);
  return (
    /^vm-bill-[A-Za-z0-9-]+\.json$/.test(path.basename(normalized)) &&
    isSyncDirAuthorized(path.dirname(normalized), authorizedFolders)
  );
}

export function isFolderAuthorized(
  folder: string,
  authorizedFolders: Set<string>,
): boolean {
  if (!folder) return false;
  const normalizedFolder = path.normalize(folder);
  return authorizedFolders.has(normalizedFolder);
}
