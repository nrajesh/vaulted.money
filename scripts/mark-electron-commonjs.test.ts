import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { markElectronCommonJs } from "./mark-electron-commonjs.mjs";

const rootPackage = JSON.parse(readFileSync("package.json", "utf8"));

describe("markElectronCommonJs", () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it("writes a valid package.json that marks the folder CommonJS", () => {
    dir = mkdtempSync(join(tmpdir(), "electron-commonjs-"));
    const file = markElectronCommonJs(join(dir, "dist-electron"));
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({
      type: "commonjs",
    });
  });

  // The shell echo it replaced wrote invalid JSON on Windows (cmd.exe keeps
  // single quotes), and every Windows build crashed at start.
  it("is what electron:compile uses, not a shell echo", () => {
    const compile: string = rootPackage.scripts["electron:compile"];
    expect(compile).toContain("node scripts/mark-electron-commonjs.mjs");
    expect(compile).not.toMatch(/\becho\b/);
  });
});
