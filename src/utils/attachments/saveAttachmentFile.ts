import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { offerToShare } from "@/utils/shareSaved";
import { showSuccess } from "@/utils/toast";

const toBase64 = (data: ArrayBuffer) => {
  const bytes = new Uint8Array(data);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
};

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
      data: toBase64(data),
      directory: Directory.Documents,
    });
    showSuccess(savedMessage);
    await offerToShare(written?.uri);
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
