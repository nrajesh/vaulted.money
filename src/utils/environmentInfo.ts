import { Capacitor } from "@capacitor/core";
import { getAppVersion } from "@/utils/appVersion";

/**
 * What a bug report needs to know about where the app is running: the exact
 * app version, the operating system and its version, the device model where the
 * platform shares it, and the browser or shell. It is read from the page's own
 * user agent and the build, so nothing about the person or their data is
 * included, and nothing is sent anywhere: the report is copied or pre-filled by
 * the user.
 */
export interface EnvironmentInfo {
  /** For example "iPhone/iPad app", "Android app", "Desktop app", "Web app". */
  channel: string;
  /** The version from package.json, the same as Settings > About. */
  version: string;
  /** For example "iOS 18.7", "Android 14", "macOS 15.1", "Windows 11". */
  os: string;
  /** Model name when the platform gives one (Android does; iOS does not). */
  device?: string;
  /** For example "Safari 18.1", "Chrome 131", "Electron 33 (Chrome 130)". */
  browser: string;
}

const firstMatch = (text: string, pattern: RegExp) => pattern.exec(text)?.[1];

/** Reads the operating system out of a user agent string. */
export const parseOperatingSystem = (agent: string): string => {
  const ios = firstMatch(agent, /(?:iPhone|CPU) OS (\d+(?:_\d+)*)/);
  if (/iPhone|iPad|iPod/.test(agent) && ios) {
    return `iOS ${ios.replace(/_/g, ".")}`;
  }
  const android = firstMatch(agent, /Android (\d+(?:\.\d+)*)/);
  if (android) return `Android ${android}`;
  const windows = firstMatch(agent, /Windows NT (\d+\.\d+)/);
  if (windows) {
    // Windows 10 and 11 both say NT 10.0, so the number cannot tell them apart.
    return windows === "10.0" ? "Windows 10 or 11" : `Windows NT ${windows}`;
  }
  const mac = firstMatch(agent, /Mac OS X (\d+(?:_\d+)*)/);
  // Browsers freeze this number at 10.15, so it is the system family only.
  if (mac) return `macOS (reported as ${mac.replace(/_/g, ".")})`;
  if (/CrOS/.test(agent)) return "ChromeOS";
  if (/Linux/.test(agent)) return "Linux";
  return "Unknown";
};

/** The device model, when the user agent carries one (Android does). */
export const parseDeviceModel = (agent: string): string | undefined => {
  const model = firstMatch(agent, /Android [\d.]+; ([^;)]+?)(?: Build\/|;|\))/);
  return model && model !== "K" ? model.trim() : undefined;
};

/** The browser or app shell with its major version. */
export const parseBrowser = (agent: string): string => {
  const electron = firstMatch(agent, /Electron\/(\d+)/);
  if (electron) {
    const chrome = firstMatch(agent, /Chrome\/(\d+)/);
    return `Electron ${electron}${chrome ? ` (Chrome ${chrome})` : ""}`;
  }
  const edge = firstMatch(agent, /(?:Edg|EdgA|EdgiOS)\/(\d+)/);
  if (edge) return `Edge ${edge}`;
  const firefox = firstMatch(agent, /(?:Firefox|FxiOS)\/(\d+)/);
  if (firefox) return `Firefox ${firefox}`;
  const opera = firstMatch(agent, /(?:OPR|OPiOS)\/(\d+)/);
  if (opera) return `Opera ${opera}`;
  const chrome = firstMatch(agent, /(?:Chrome|CriOS)\/(\d+)/);
  if (chrome) return `Chrome ${chrome}`;
  const safari = firstMatch(agent, /Version\/(\d+(?:\.\d+)?).*Safari/);
  if (safari) return `Safari ${safari}`;
  // The apps' own web view carries no browser name.
  if (/AppleWebKit/.test(agent)) return "WebKit web view";
  return "Unknown";
};

const channelFor = (agent: string): string => {
  const platform = Capacitor.getPlatform();
  if (platform === "ios") return "iPhone/iPad app";
  if (platform === "android") return "Android app";
  return agent.includes("Electron") ? "Desktop app" : "Web app";
};

/** Everything that can be read at once; see `getBuildNumber` for the rest. */
export const getEnvironmentInfo = (
  agent: string = typeof navigator !== "undefined" ? navigator.userAgent : "",
): EnvironmentInfo => ({
  channel: channelFor(agent),
  version: getAppVersion(),
  os: parseOperatingSystem(agent),
  device: parseDeviceModel(agent),
  browser: parseBrowser(agent),
});

/**
 * The store build number of the iPhone, iPad or Android app (for example "16"),
 * which tells two builds of one version apart. Empty on the web and desktop.
 */
export const getBuildNumber = async (): Promise<string> => {
  if (!Capacitor.isNativePlatform()) return "";
  try {
    const { App } = await import("@capacitor/app");
    return (await App.getInfo()).build;
  } catch {
    return "";
  }
};

/** The lines of a diagnostics report that describe the environment. */
export const environmentLines = (
  info: EnvironmentInfo,
  extras: { build?: string; language?: string; screen?: string } = {},
): string[] =>
  [
    `App: ${info.channel}`,
    `App version: v${info.version}${extras.build ? ` (build ${extras.build})` : ""}`,
    `OS: ${info.os}`,
    info.device ? `Device: ${info.device}` : undefined,
    `Browser: ${info.browser}`,
    extras.language ? `Language: ${extras.language}` : undefined,
    extras.screen ? `Screen: ${extras.screen}` : undefined,
  ].filter((line): line is string => Boolean(line));
