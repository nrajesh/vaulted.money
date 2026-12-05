import { describe, expect, it, vi } from "vitest";
import * as fs from "fs";
import * as path from "path";
import { buildTrayMenuTemplate, trayIconPath, usesTray } from "./tray";

describe("tray icon (Windows and Linux)", () => {
  it("is used on Windows and Linux, where there is no Dock to reopen the window", () => {
    expect(usesTray("win32")).toBe(true);
    expect(usesTray("linux")).toBe(true);
    expect(usesTray("darwin")).toBe(false);
  });

  it("offers to open the window, quick hide and quit", () => {
    const open = vi.fn();
    const quickHide = vi.fn();
    const quit = vi.fn();
    const template = buildTrayMenuTemplate({
      appName: "Vaulted Money",
      open,
      quickHide,
      quit,
    });
    const labelled = template.filter((item) => item.label);
    expect(labelled.map((item) => item.label)).toEqual([
      "Open Vaulted Money",
      "Quick Hide",
      "Quit Vaulted Money",
    ]);
    labelled[0].click?.(
      undefined as never,
      undefined as never,
      undefined as never,
    );
    labelled[1].click?.(
      undefined as never,
      undefined as never,
      undefined as never,
    );
    labelled[2].click?.(
      undefined as never,
      undefined as never,
      undefined as never,
    );
    expect(open).toHaveBeenCalledOnce();
    expect(quickHide).toHaveBeenCalledOnce();
    expect(quit).toHaveBeenCalledOnce();
  });

  it("loads its image from the app's resources once installed", () => {
    expect(
      trayIconPath({
        platform: "linux",
        isPackaged: true,
        resourcesPath: "/opt/Vaulted Money/resources",
        appPath: "/ignored",
      }),
    ).toBe(path.join("/opt/Vaulted Money/resources", "tray", "tray.png"));
  });

  it("loads its image from the repository while developing", () => {
    expect(
      trayIconPath({
        platform: "linux",
        isPackaged: false,
        resourcesPath: "/ignored",
        appPath: "/repo",
      }),
    ).toBe(path.join("/repo", "assets", "tray", "tray.png"));
  });

  it("uses the multi-size .ico on Windows", () => {
    expect(
      trayIconPath({
        platform: "win32",
        isPackaged: true,
        resourcesPath: "C:\\Program Files\\Vaulted Money\\resources",
        appPath: "/ignored",
      }),
    ).toBe(
      path.join(
        "C:\\Program Files\\Vaulted Money\\resources",
        "tray",
        "tray.ico",
      ),
    );
  });

  it("ships a Windows icon with the small sizes the tray uses", () => {
    // ICO header: reserved (2 bytes), type 1 (2), image count (2), then one
    // 16-byte entry per image whose first byte is the width (0 means 256).
    const ico = fs.readFileSync(
      path.join(__dirname, "..", "assets", "tray", "tray.ico"),
    );
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    const widths = Array.from(
      { length: count },
      (_, index) => ico[6 + index * 16] || 256,
    );
    expect(widths).toEqual(expect.arrayContaining([16, 20, 24, 32, 48]));
  });
});
