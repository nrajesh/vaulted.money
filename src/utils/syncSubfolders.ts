/**
 * The only subfolders a sync folder may hold. Attached bills live in `bills/`
 * beside `ledger.json`. Every storage adapter (web, desktop, phones) accepts
 * exactly these names and nothing else, so a name from outside can never walk
 * out of the folder the person picked.
 */
export const SYNC_SUBFOLDERS = ["bills"] as const;

export type SyncSubfolder = (typeof SYNC_SUBFOLDERS)[number];

/** Throws unless `name` is one of the fixed subfolders. */
export const requireSyncSubfolder = (name: string): SyncSubfolder => {
  if (!(SYNC_SUBFOLDERS as readonly string[]).includes(name)) {
    throw new Error(`Invalid sync subfolder: ${name}`);
  }
  return name as SyncSubfolder;
};
