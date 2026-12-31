import {
  requireBillFile,
  requireSyncSubfolder,
  type SyncSubfolder,
} from "./syncSubfolders";

/**
 * Wrapper for the Web File System Access API
 */

export const getWebDirectoryHandle =
  async (): Promise<FileSystemDirectoryHandle> => {
    if (!("showDirectoryPicker" in window)) {
      throw new Error(
        "Your browser does not support local folder sync. Please use Chrome, Edge, or the Vaulted Money desktop app.",
      );
    }
    // @ts-expect-error - showDirectoryPicker is not yet in all TS definitions
    return await window.showDirectoryPicker({
      mode: "readwrite",
    });
  };

export const verifyWebPermission = async (
  handle: FileSystemDirectoryHandle,
  withPrompt = true,
): Promise<boolean> => {
  const options = { mode: "readwrite" as const };
  // @ts-expect-error - queryPermission type
  if ((await handle.queryPermission(options)) === "granted") {
    return true;
  }
  if (withPrompt) {
    // @ts-expect-error - requestPermission type
    if ((await handle.requestPermission(options)) === "granted") {
      return true;
    }
  }
  return false;
};

export const readWebFile = async (
  handle: FileSystemDirectoryHandle,
  filename: string,
  subfolder?: SyncSubfolder,
): Promise<string> => {
  // Reading never creates the subfolder: a folder without one throws NotFound.
  const directory = subfolder
    ? await handle.getDirectoryHandle(requireSyncSubfolder(subfolder), {
        create: false,
      })
    : handle;
  const fileHandle = await directory.getFileHandle(filename, { create: false });
  const file = await fileHandle.getFile();
  return await file.text();
};

export const writeWebFile = async (
  handle: FileSystemDirectoryHandle,
  filename: string,
  content: string,
  subfolder?: SyncSubfolder,
): Promise<void> => {
  const directory = subfolder
    ? await handle.getDirectoryHandle(requireSyncSubfolder(subfolder), {
        create: true,
      })
    : handle;
  const fileHandle = await directory.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
};

export const deleteWebFile = async (
  handle: FileSystemDirectoryHandle,
  filename: string,
  subfolder?: SyncSubfolder,
): Promise<void> => {
  requireBillFile(filename);
  try {
    const directory = subfolder
      ? await handle.getDirectoryHandle(requireSyncSubfolder(subfolder), {
          create: false,
        })
      : handle;
    await directory.removeEntry(filename);
  } catch (error) {
    // Already gone, or the subfolder is.
    if ((error as Error)?.name !== "NotFoundError") throw error;
  }
};
