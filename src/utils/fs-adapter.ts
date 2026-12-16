import { Capacitor } from "@capacitor/core";
import { isElectron } from "./electron";
import {
  getWebDirectoryHandle,
  verifyWebPermission,
  readWebFile,
  writeWebFile,
} from "./fs-web";
import {
  getElectronDirectoryPath,
  verifyElectronPermission,
  readElectronFile,
  writeElectronFile,
} from "./fs-electron";
import {
  getCapacitorDirectoryHandle,
  verifyCapacitorPermission,
  readCapacitorFile,
  writeCapacitorFile,
} from "./fs-capacitor";

import { requireSyncSubfolder, type SyncSubfolder } from "./syncSubfolders";

export const selectSyncDirectory = async (): Promise<unknown> => {
  if (Capacitor.isNativePlatform()) {
    return await getCapacitorDirectoryHandle();
  } else if (isElectron()) {
    return await getElectronDirectoryPath();
  } else {
    return await getWebDirectoryHandle();
  }
};

export const checkSyncPermission = async (
  handleOrPath: unknown,
  withPrompt = true,
): Promise<boolean> => {
  if (!handleOrPath) return false;

  if (Capacitor.isNativePlatform()) {
    return await verifyCapacitorPermission();
  } else if (isElectron()) {
    return await verifyElectronPermission(handleOrPath as string);
  } else {
    return await verifyWebPermission(
      handleOrPath as FileSystemDirectoryHandle,
      withPrompt,
    );
  }
};

export const readSyncFile = async (
  handleOrPath: unknown,
  filename: string,
  subfolder?: SyncSubfolder,
): Promise<string> => {
  if (subfolder) requireSyncSubfolder(subfolder);
  if (Capacitor.isNativePlatform()) {
    return await readCapacitorFile(handleOrPath as string, filename, subfolder);
  } else if (isElectron()) {
    return await readElectronFile(handleOrPath as string, filename, subfolder);
  } else {
    return await readWebFile(
      handleOrPath as FileSystemDirectoryHandle,
      filename,
      subfolder,
    );
  }
};

export const writeSyncFile = async (
  handleOrPath: unknown,
  filename: string,
  content: string,
  subfolder?: SyncSubfolder,
): Promise<void> => {
  if (subfolder) requireSyncSubfolder(subfolder);
  if (Capacitor.isNativePlatform()) {
    await writeCapacitorFile(
      handleOrPath as string,
      filename,
      content,
      subfolder,
    );
  } else if (isElectron()) {
    await writeElectronFile(
      handleOrPath as string,
      filename,
      content,
      subfolder,
    );
  } else {
    await writeWebFile(
      handleOrPath as FileSystemDirectoryHandle,
      filename,
      content,
      subfolder,
    );
  }
};
