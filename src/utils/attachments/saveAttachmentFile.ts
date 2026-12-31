import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { shareAndSayWhere } from "@/utils/shareSaved";
import { bytesToBase64 } from "@/utils/bytesToBase64";

/**
 * Saves an attachment's file where the person can find it: Documents on
 * phones, a normal download on the web and desktop.
 */
export const saveAttachmentFile = async (
  fileName: string,
  data: ArrayBuffer,
  mimeType: string,
  savedMessage: string,
): Promise<void> => {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: fileName,
      data: bytesToBase64(new Uint8Array(data)),
      directory: Directory.Documents,
    });
    await shareAndSayWhere(written?.uri, savedMessage);
    return;
  }
  const url = URL.createObjectURL(new Blob([data], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 100);
};
