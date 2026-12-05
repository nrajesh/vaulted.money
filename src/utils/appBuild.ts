import { Capacitor } from "@capacitor/core";
import { isElectron } from "@/utils/electron";

/**
 * True in the iOS, Android and desktop apps, false on the website (including
 * the website opened on a phone). Chrome that only the website needs, such as
 * the footer, is gated on this.
 */
export const isAppBuild = (): boolean =>
  Capacitor.isNativePlatform() || isElectron();
