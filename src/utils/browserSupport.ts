/**
 * Brave is built on Chromium but ships with the folder picker (the File System
 * Access API) switched off, which sync and scheduled backups need. Its own
 * flag turns it on, so the "browser not supported" notices say so.
 */
export const BRAVE_FLAG_ADDRESS = "brave://flags/#file-system-access-api";

/** True in Brave. Brave answers through `navigator.brave`, not the user agent. */
export const detectBrave = async (): Promise<boolean> => {
  const brave = (
    navigator as Navigator & { brave?: { isBrave?: () => Promise<boolean> } }
  ).brave;
  try {
    return Boolean(await brave?.isBrave?.());
  } catch {
    return false;
  }
};
