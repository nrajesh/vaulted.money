import { beforeEach, describe, expect, it, vi } from "vitest";
import { Capacitor } from "@capacitor/core";
import {
  describeDeviceModel,
  getDetailedEnvironmentInfo,
  environmentLines,
  getEnvironmentInfo,
  parseBrowser,
  parseDeviceModel,
  parseOperatingSystem,
} from "./environmentInfo";
import {
  buildFeedbackDiagnostics,
  buildGitHubFeedbackUrl,
} from "./feedbackLinks";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP1A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const ELECTRON =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) vaulted-money/2.6.0 Chrome/130.0.6723.0 Electron/33.2.0 Safari/537.36";
const WINDOWS_EDGE =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0";

describe("environment details for bug reports", () => {
  it("reads the iOS version, and calls the app's own web view that", () => {
    expect(parseOperatingSystem(IPHONE)).toBe("iOS 18.7");
    expect(parseBrowser(IPHONE)).toBe("WebKit web view");
    expect(parseBrowser(IPHONE_SAFARI)).toBe("Safari 18.1");
    expect(parseDeviceModel(IPHONE)).toBeUndefined();
  });

  it("reads Android's version and model", () => {
    expect(parseOperatingSystem(ANDROID)).toBe("Android 14");
    expect(parseDeviceModel(ANDROID)).toBe("Pixel 8");
    expect(parseBrowser(ANDROID)).toBe("Chrome 131");
  });

  it("names Electron with its Chrome", () => {
    expect(parseBrowser(ELECTRON)).toBe("Electron 33 (Chrome 130)");
    expect(parseOperatingSystem(ELECTRON)).toContain("macOS");
  });

  it("does not claim Windows 10 or 11 from a number that cannot tell", () => {
    expect(parseOperatingSystem(WINDOWS_EDGE)).toBe("Windows 10 or 11");
    expect(parseBrowser(WINDOWS_EDGE)).toBe("Edge 131");
  });

  it("puts the version, build and platform in the diagnostics", () => {
    vi.stubGlobal("__APP_VERSION__", "2.6.0");
    const text = buildFeedbackDiagnostics({
      pathname: "/dashboard",
      feedbackKind: "bug",
      userAgent: IPHONE,
      generatedAt: "2026-12-17T08:56:52.360Z",
      environment: getEnvironmentInfo(IPHONE),
      build: "16",
      language: "en-GB",
      screen: "393x852 @3x",
    });
    vi.unstubAllGlobals();
    expect(text).toContain("App version: v2.6.0 (build 16)");
    expect(text).toContain("OS: iOS 18.7");
    expect(text).toContain("Browser: WebKit web view");
    expect(text).toContain("Language: en-GB");
    expect(text).toContain("Screen: 393x852 @3x");
    expect(text).toContain(`User Agent: ${IPHONE}`);
    expect(text).not.toContain("Device:");
  });

  it("fills the Environment section of the GitHub issue", () => {
    vi.stubGlobal("__APP_VERSION__", "2.6.0");
    const url = buildGitHubFeedbackUrl("bug", {
      pathname: "/budgets",
      environment: getEnvironmentInfo(ANDROID),
    });
    vi.unstubAllGlobals();
    const body = new URL(url).searchParams.get("body") ?? "";
    expect(body).toContain("v2.6.0");
    expect(body).toContain("Android 14 (Pixel 8)");
    expect(body).toContain("Chrome 131");
    expect(body).not.toContain("[e.g.");
  });

  it("puts the build number in the GitHub issue too", () => {
    vi.stubGlobal("__APP_VERSION__", "2.6.0");
    const url = buildGitHubFeedbackUrl("bug", {
      pathname: "/budgets",
      environment: getEnvironmentInfo(IPHONE),
      build: "16",
    });
    vi.unstubAllGlobals();
    expect(new URL(url).searchParams.get("body")).toContain(
      "v2.6.0 (build 16)",
    );
  });

  it("leaves out empty extras", () => {
    const lines = environmentLines(getEnvironmentInfo(IPHONE));
    expect(lines.some((line) => line.startsWith("Device:"))).toBe(false);
    expect(lines.some((line) => line.startsWith("Language:"))).toBe(false);
  });
});

const getInfo = vi.hoisted(() => vi.fn());
vi.mock("@capacitor/device", () => ({ Device: { getInfo } }));

describe("exact device details from the native app", () => {
  beforeEach(() => {
    getInfo.mockReset();
    vi.restoreAllMocks();
  });

  it("names the iPhone model and keeps the identifier", async () => {
    vi.spyOn(Capacitor, "isNativePlatform").mockReturnValue(true);
    vi.spyOn(Capacitor, "getPlatform").mockReturnValue("ios");
    getInfo.mockResolvedValue({
      model: "iPhone16,1",
      manufacturer: "Apple",
      platform: "ios",
      operatingSystem: "ios",
      osVersion: "18.7.1",
    });
    const info = await getDetailedEnvironmentInfo(IPHONE);
    expect(info.device).toBe("iPhone 15 Pro (iPhone16,1)");
    expect(info.os).toBe("iOS 18.7.1");
  });

  it("shows an unknown iPad by its identifier", () => {
    expect(describeDeviceModel("iPad14,3", "Apple", "ios")).toBe("iPad14,3");
  });

  it("adds the maker to an Android model", async () => {
    expect(describeDeviceModel("Pixel 8", "Google", "android")).toBe(
      "Google Pixel 8",
    );
    expect(describeDeviceModel("Samsung SM-S911B", "samsung", "android")).toBe(
      "Samsung SM-S911B",
    );
  });

  it("falls back to the user agent when the call fails", async () => {
    vi.spyOn(Capacitor, "isNativePlatform").mockReturnValue(true);
    getInfo.mockRejectedValue(new Error("no plugin"));
    const info = await getDetailedEnvironmentInfo(ANDROID);
    expect(info.device).toBe("Pixel 8");
    expect(info.os).toBe("Android 14");
  });

  it("does not call the plugin on web or desktop", async () => {
    vi.spyOn(Capacitor, "isNativePlatform").mockReturnValue(false);
    const info = await getDetailedEnvironmentInfo(ELECTRON);
    expect(getInfo).not.toHaveBeenCalled();
    expect(info.browser).toContain("Electron 33");
  });
});
