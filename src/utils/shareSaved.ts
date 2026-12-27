import { Share } from "@capacitor/share";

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
