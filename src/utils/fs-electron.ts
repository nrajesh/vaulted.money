import { ElectronAPI } from "./electron";
import { getRunningQuickHide } from "@/lib/quickHide";

import {
  requireBillFile,
  requireSyncSubfolder,
  type SyncSubfolder,
} from "./syncSubfolders";

const fileSegments = (
  path: string,
  filename: string,
  subfolder?: SyncSubfolder,
) =>
  subfolder
    ? [path, requireSyncSubfolder(subfolder), filename]
    : [path, filename];

/**
 * Wrapper for Electron fs API
 * Relies on the preload script exposing ipcRenderer methods
 */

export const getElectronDirectoryPath = async (): Promise<string | null> => {
  const electron = (window as unknown as { electron?: ElectronAPI }).electron;
  if (!electron) return null;
  // The folder dialog takes the focus; quick hide must not cover the app
  // halfway through choosing a folder.
  const quickHide = getRunningQuickHide();
  return quickHide
    ? quickHide.withoutHidingOnLeave(() => electron.selectDirectory())
    : await electron.selectDirectory();
};

export const verifyElectronPermission = async (
  path: string,
): Promise<boolean> => {
  const electron = (window as unknown as { electron?: ElectronAPI }).electron;
  if (!electron) return !!path;
  return await electron.checkDirectoryAccess(path);
};

export const readElectronFile = async (
  path: string,
  filename: string,
  subfolder?: SyncSubfolder,
): Promise<string> => {
  const electron = (window as unknown as { electron?: ElectronAPI }).electron;
  if (!electron) throw new Error("Electron API not available");
  const fullPath = await electron.joinPath(
    ...fileSegments(path, filename, subfolder),
  );
  return await electron.readFile(fullPath);
};

export const writeElectronFile = async (
  path: string,
  filename: string,
  content: string,
  subfolder?: SyncSubfolder,
): Promise<void> => {
  const electron = (window as unknown as { electron?: ElectronAPI }).electron;
  if (!electron) throw new Error("Electron API not available");
  const fullPath = await electron.joinPath(
    ...fileSegments(path, filename, subfolder),
  );
  await electron.writeFile(fullPath, content);
};

export const deleteElectronFile = async (
  path: string,
  filename: string,
  subfolder?: SyncSubfolder,
): Promise<void> => {
  const electron = (window as unknown as { electron?: ElectronAPI }).electron;
  if (!electron?.deleteBillFile) throw new Error("Electron API not available");
  const fullPath = await electron.joinPath(
    ...fileSegments(path, requireBillFile(filename), subfolder),
  );
  await electron.deleteBillFile(fullPath);
};
