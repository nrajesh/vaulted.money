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

/** Marketing names for recent iPhones; iOS only reports the identifier. */
const IPHONE_NAMES: Record<string, string> = {
  "iPhone12,1": "iPhone 11",
  "iPhone12,3": "iPhone 11 Pro",
  "iPhone12,5": "iPhone 11 Pro Max",
  "iPhone12,8": "iPhone SE (2nd generation)",
  "iPhone13,1": "iPhone 12 mini",
  "iPhone13,2": "iPhone 12",
  "iPhone13,3": "iPhone 12 Pro",
  "iPhone13,4": "iPhone 12 Pro Max",
  "iPhone14,2": "iPhone 13 Pro",
  "iPhone14,3": "iPhone 13 Pro Max",
  "iPhone14,4": "iPhone 13 mini",
  "iPhone14,5": "iPhone 13",
  "iPhone14,6": "iPhone SE (3rd generation)",
  "iPhone14,7": "iPhone 14",
  "iPhone14,8": "iPhone 14 Plus",
  "iPhone15,2": "iPhone 14 Pro",
  "iPhone15,3": "iPhone 14 Pro Max",
  "iPhone15,4": "iPhone 15",
  "iPhone15,5": "iPhone 15 Plus",
  "iPhone16,1": "iPhone 15 Pro",
  "iPhone16,2": "iPhone 15 Pro Max",
  "iPhone17,1": "iPhone 16 Pro",
  "iPhone17,2": "iPhone 16 Pro Max",
  "iPhone17,3": "iPhone 16",
  "iPhone17,4": "iPhone 16 Plus",
  "iPhone17,5": "iPhone 16e",
};

/** Turns what the device reports into a readable model name. */
export const describeDeviceModel = (
  model: string,
  manufacturer: string | undefined,
  platform: string,
): string | undefined => {
  const trimmed = model.trim();
  if (!trimmed) return undefined;
  if (platform === "ios") {
    const name = IPHONE_NAMES[trimmed];
    // Keep the identifier too: iPads and newer phones show it alone.
    return name ? `${name} (${trimmed})` : trimmed;
  }
  const maker = manufacturer?.trim();
  if (!maker || trimmed.toLowerCase().startsWith(maker.toLowerCase())) {
    return trimmed;
  }
  return `${maker.charAt(0).toUpperCase()}${maker.slice(1)} ${trimmed}`;
};

/**
 * The environment with the exact device model and OS version from the native
 * app (iOS shares no model in its user agent). It stays on the device. On the
 * web and desktop, or if the plugin call fails, it is the user-agent reading.
 */
export const getDetailedEnvironmentInfo = async (
  agent?: string,
): Promise<EnvironmentInfo> => {
  const info = getEnvironmentInfo(agent);
  if (!Capacitor.isNativePlatform()) return info;
  try {
    const { Device } = await import("@capacitor/device");
    const details = await Device.getInfo();
    const platform = details.platform;
    const osName =
      details.operatingSystem === "ios"
        ? "iOS"
        : details.operatingSystem === "android"
          ? "Android"
          : undefined;
    return {
      ...info,
      os:
        osName && details.osVersion
          ? `${osName} ${details.osVersion}`
          : info.os,
      device:
        describeDeviceModel(details.model, details.manufacturer, platform) ??
        info.device,
    };
  } catch {
    return info;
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
