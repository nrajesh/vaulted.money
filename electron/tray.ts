import type { MenuItemConstructorOptions } from "electron";
import * as path from "path";

/**
 * The notification-area (tray) icon on Windows and Linux.
 *
 * Closing the window only hides it, so scheduled backups and the Local API
 * keep running (the data lives in the window's renderer). On a Mac the Dock
 * icon brings the window back; Windows and Linux have no equivalent, so the
 * tray icon does that job, and is also where the app is quit.
 */
export function usesTray(platform: NodeJS.Platform): boolean {
  return platform === "win32" || platform === "linux";
}

export interface TrayMenuOptions {
  appName: string;
  open: () => void;
  quickHide: () => void;
  quit: () => void;
}

export function buildTrayMenuTemplate({
  appName,
  open,
  quickHide,
  quit,
}: TrayMenuOptions): MenuItemConstructorOptions[] {
  return [
    { label: `Open ${appName}`, click: open },
    { label: "Quick Hide", click: quickHide },
    { type: "separator" },
    { label: `Quit ${appName}`, click: quit },
  ];
}

/**
 * Where the tray image is. Installed apps ship it as an extra resource (see
 * "extraResources" in package.json); in development it is read from the repo.
 *
 * Windows gets an .ico holding every size from 16 to 256 pixels, so it can
 * pick a sharp one for each display scale. A single PNG was shrunk to a
 * blurry dot there. Linux reads tray.png (and tray@2x.png on sharp screens).
 */
export function trayIconPath({
  platform,
  isPackaged,
  resourcesPath,
  appPath,
}: {
  platform: NodeJS.Platform;
  isPackaged: boolean;
  resourcesPath: string;
  appPath: string;
}): string {
  const file = platform === "win32" ? "tray.ico" : "tray.png";
  return isPackaged
    ? path.join(resourcesPath, "tray", file)
    : path.join(appPath, "assets", "tray", file);
}
