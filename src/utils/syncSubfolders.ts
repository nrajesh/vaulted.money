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

/**
 * The only files sync may delete: one attached bill's file. Every adapter, the
 * desktop's main process and both phone plugins check the name again, so
 * nothing else in the person's folder can ever be removed.
 */
const BILL_FILE = /^vm-bill-[A-Za-z0-9-]+\.json$/;

/** Throws unless `name` is an attached bill's file. */
export const requireBillFile = (name: string): string => {
  if (!BILL_FILE.test(name)) throw new Error(`Not a bill file: ${name}`);
  return name;
};
