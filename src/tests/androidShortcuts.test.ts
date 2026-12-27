import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// An Android shortcut names the installed app outright, and that name is the
// Gradle applicationId, not the Java package. A wrong one opens nothing.
const read = (path: string) => readFileSync(path, "utf8");
const main = "android/app/src/main/res/xml/shortcuts.xml";
const github = "android/app/src/githubRelease/res/xml/shortcuts.xml";
const appId = /applicationId "([^"]+)"/.exec(
  read("android/app/build.gradle"),
)![1];
const targets = (xml: string) =>
  [...xml.matchAll(/targetPackage="([^"]+)"/g)].map((match) => match[1]);

describe("Android app icon shortcuts", () => {
  it("point at the app that is installed", () => {
    expect(targets(read(main)).length).toBeGreaterThan(0);
    expect(new Set(targets(read(main)))).toEqual(new Set([appId]));
  });

  it("point at the GitHub copy in the GitHub build", () => {
    expect(read(github)).toBe(
      read(main).replaceAll(
        `targetPackage="${appId}"`,
        `targetPackage="${appId}.github"`,
      ),
    );
    expect(read("android/app/build.gradle")).toContain("src/githubRelease/res");
  });
});
