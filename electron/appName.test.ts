import { describe, expect, it, vi } from "vitest";
import * as fs from "fs";
import * as path from "path";
import {
  APP_DISPLAY_NAME,
  chooseDataFolder,
  LEGACY_DATA_FOLDER_NAME,
} from "./appName";

const appData = path.join("/home", "jane", ".config");
const current = path.join(appData, "Vaulted Money");
const legacy = path.join(appData, "vite_react_shadcn_ts");

function folders(...present: string[]) {
  const existing = new Set(present);
  return {
    exists: (folder: string) => existing.has(folder),
    rename: vi.fn((from: string, to: string) => {
      existing.delete(from);
      existing.add(to);
    }),
  };
}

describe("the name the desktop app shows", () => {
  it("is the product name", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf-8"),
    );
    expect(APP_DISPLAY_NAME).toBe(pkg.build.productName);
    expect(pkg.name).not.toBe(LEGACY_DATA_FOLDER_NAME);
  });

  it("is what the tray, the menus, the window title and the data folder use", () => {
    const main = fs.readFileSync(path.join(__dirname, "main.ts"), "utf-8");
    expect(main).toMatch(/app\.setName\(APP_DISPLAY_NAME\)/);
    // Named before the single-instance lock, which already reads userData.
    const setUserData = main.search(/app\.setPath\(\s*"userData"/);
    expect(setUserData).toBeGreaterThan(-1);
    expect(setUserData).toBeLessThan(main.indexOf("requestSingleInstanceLock"));
    // A data folder given with --user-data-dir (the marketing takes use a
    // throwaway one) must win over the default, or a take writes into the
    // real data folder.
    expect(main).toMatch(
      /if \(!app\.commandLine\.hasSwitch\("user-data-dir"\)\) \{\s*app\.setPath\(\s*"userData"/,
    );
    expect(main).toMatch(/title: APP_DISPLAY_NAME/);
    expect(main).toMatch(
      /on\("page-title-updated", \(event\) => event\.preventDefault\(\)\)/,
    );
  });
});

describe("chooseDataFolder", () => {
  it("uses the Vaulted Money folder on a fresh install", () => {
    const fake = folders();
    expect(chooseDataFolder({ appData, windowsStore: false, ...fake })).toBe(
      current,
    );
    expect(fake.rename).not.toHaveBeenCalled();
  });

  it("moves the old folder to the new name, data and all", () => {
    const fake = folders(legacy);
    expect(chooseDataFolder({ appData, windowsStore: false, ...fake })).toBe(
      current,
    );
    expect(fake.rename).toHaveBeenCalledWith(legacy, current);
  });

  it("never moves anything once the new folder exists", () => {
    const fake = folders(legacy, current);
    expect(chooseDataFolder({ appData, windowsStore: false, ...fake })).toBe(
      current,
    );
    expect(fake.rename).not.toHaveBeenCalled();
  });

  it("keeps using the old folder when the move fails", () => {
    const fake = folders(legacy);
    fake.rename.mockImplementation(() => {
      throw new Error("EBUSY");
    });
    expect(chooseDataFolder({ appData, windowsStore: false, ...fake })).toBe(
      legacy,
    );
  });

  it("leaves the old folder in place in the Microsoft Store version", () => {
    const fake = folders(legacy);
    expect(chooseDataFolder({ appData, windowsStore: true, ...fake })).toBe(
      legacy,
    );
    expect(fake.rename).not.toHaveBeenCalled();
  });
});
