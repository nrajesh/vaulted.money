import { Share } from "@capacitor/share";
import { showSuccess } from "@/utils/toast";

/**
 * On phones, after a file is saved, opens the share sheet so the person can
 * send it on (iCloud, Mail and so on). The file stays saved either way, so
 * closing the sheet or having nothing to share with is not an error.
 */
export const offerToShare = async (uri: string | undefined) => {
  if (!uri) return;
  try {
    await Share.share({ files: [uri] });
  } catch {
    // Closed without sharing.
  }
};

/** Long enough to read a folder and a file name. */
const READING_TIME = 8000;

/**
 * Offers the share sheet, then says where the file is. In that order: the
 * sheet covers the screen, so a message shown first is gone before it closes.
 */
export const shareAndSayWhere = async (
  uri: string | undefined,
  location: string,
  /** What was saved, e.g. "Backup saved"; the place then goes below it. */
  title?: string,
) => {
  await offerToShare(uri);
  if (title) {
    showSuccess(title, { description: location, duration: READING_TIME });
  } else {
    showSuccess(location, { duration: READING_TIME });
  }
};
