import { Capacitor } from "@capacitor/core";
import { isElectron } from "@/utils/electron";

/**
 * True in the iOS, Android and desktop apps, false on the website (including
 * the website opened on a phone). Chrome that only the website needs, such as
 * the footer, is gated on this.
 */
export const isAppBuild = (): boolean =>
  Capacitor.isNativePlatform() || isElectron();

/**
 * `accept` value for the backup file pickers. iOS (the app and Safari) greys
 * out files whose extension it has no type for, and `.lock` has none, so
 * encrypted backups could not be selected. On iOS the picker takes any file;
 * the import itself checks the contents. Elsewhere the list narrows it down.
 */
export const backupFileAccept = (): string =>
  Capacitor.getPlatform() === "ios" ||
  (typeof navigator !== "undefined" &&
    /iPhone|iPad|iPod/.test(navigator.userAgent))
    ? ""
    : ".json,.lock,.zip";
