import { describe, expect, it } from "vitest";
import * as fs from "fs";
import * as path from "path";
import { APP_DISPLAY_NAME } from "./appName";

describe("the name the desktop app shows", () => {
  it("is the product name, not the package name", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf-8"),
    );
    expect(APP_DISPLAY_NAME).toBe(pkg.build.productName);
    // The package name also names the data folder, so it must not change.
    expect(pkg.name).toBe("vite_react_shadcn_ts");
  });

  it("is what the tray, the menus and the window title use", () => {
    const main = fs.readFileSync(path.join(__dirname, "main.ts"), "utf-8");
    // app.name is the package name ("vite_react_shadcn_ts").
    expect(main).not.toMatch(/\bapp\.name\b/);
    expect(main).toMatch(/title: APP_DISPLAY_NAME/);
    expect(main).toMatch(
      /on\("page-title-updated", \(event\) => event\.preventDefault\(\)\)/,
    );
  });
});
