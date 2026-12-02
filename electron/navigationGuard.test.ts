import { describe, expect, it } from "vitest";
import { externalUrlToOpen, isAppUrl } from "./navigationGuard";

const packaged = "file:///Applications/Vaulted%20Money.app/dist/index.html";

describe("isAppUrl", () => {
  it("allows the app's own page with any route", () => {
    expect(isAppUrl(`${packaged}#/ledgers`, packaged)).toBe(true);
    expect(isAppUrl(`${packaged}?x=1#/settings`, packaged)).toBe(true);
  });

  it("refuses web pages and other local files", () => {
    expect(isAppUrl("https://example.com/", packaged)).toBe(false);
    expect(isAppUrl("file:///tmp/page.html", packaged)).toBe(false);
    expect(isAppUrl("javascript:alert(1)", packaged)).toBe(false);
    expect(isAppUrl("not a url", packaged)).toBe(false);
  });

  it("allows only the dev server's origin in development", () => {
    const dev = "http://localhost:8081/";
    expect(isAppUrl("http://localhost:8081/#/ledgers", dev)).toBe(true);
    expect(isAppUrl("http://localhost:9999/", dev)).toBe(false);
    expect(isAppUrl("https://example.com/", dev)).toBe(false);
  });
});

describe("externalUrlToOpen", () => {
  it("passes web and mail links to the browser", () => {
    expect(externalUrlToOpen("https://github.com/x")).toBe(
      "https://github.com/x",
    );
    expect(externalUrlToOpen("mailto:a@example.com")).toBe(
      "mailto:a@example.com",
    );
  });

  it("drops local files, custom schemes and scripts", () => {
    expect(externalUrlToOpen("file:///etc/passwd")).toBeNull();
    expect(externalUrlToOpen("smb://host/share")).toBeNull();
    expect(externalUrlToOpen("javascript:alert(1)")).toBeNull();
    expect(externalUrlToOpen("nonsense")).toBeNull();
  });
});
