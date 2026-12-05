import type { DataProvider } from "@/types/dataProvider";

/**
 * "Erase and start fresh", offered on the cover after the website passkey did
 * not work. The browser cannot say whether the passkey was cancelled or is
 * gone for good, and a button that skipped it would let anyone at the screen
 * in. Starting fresh is the way out that shows nobody anything: it deletes the
 * books (and the passkey, the hidden flag and the other settings stored here)
 * and reloads to an empty app, where a backup can be restored.
 *
 * Safety copies are not kept: they live in the same database, and a copy that
 * survived would hand the books to whoever pressed the button.
 */
export const eraseThisBrowser = async (
  dataProvider: Pick<DataProvider, "clearAllData">,
  storage: Pick<Storage, "clear"> = localStorage,
  reload: () => void = () => window.location.reload(),
): Promise<void> => {
  await dataProvider.clearAllData();
  storage.clear();
  reload();
};
