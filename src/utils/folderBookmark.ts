// Pure string helpers, kept apart from the Capacitor plugin so data code
// (exports, the Local API) can use them without loading it.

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
 * A copy of a backup schedule without the folder bookmark in `path`. The
 * bookmark opens the folder, so it stays on this device: never in exports,
 * restores or API answers.
 */
export const withoutFolderBookmark = <T extends { path?: string }>(
  config: T,
): T =>
  typeof config.path === "string" && config.path.includes(BOOKMARK_MARKER)
    ? { ...config, path: unpackFolder(config.path).path }
    : config;
