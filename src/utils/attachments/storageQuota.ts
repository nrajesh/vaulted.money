/**
 * Browser storage for attached bills (spec 036). IndexedDB can be cleared by
 * the browser under storage pressure (iOS is strict), so ask once for
 * persistent storage when the first bill is saved, and warn near the quota.
 */

/** Warn when this share of the browser's quota is used. */
export const QUOTA_WARNING_SHARE = 0.8;

export const requestPersistentStorage = async (): Promise<void> => {
  try {
    if (await navigator.storage?.persisted?.()) return;
    await navigator.storage?.persist?.();
  } catch {
    // Not offered here (older WebViews): nothing to do.
  }
};

/** True when storage is nearly full; false when unknown. */
export const isStorageNearlyFull = async (): Promise<boolean> => {
  try {
    const estimate = await navigator.storage?.estimate?.();
    if (!estimate?.quota || estimate.usage === undefined) return false;
    return estimate.usage / estimate.quota >= QUOTA_WARNING_SHARE;
  } catch {
    return false;
  }
};
