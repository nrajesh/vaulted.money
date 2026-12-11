import { describe, expect, it } from "vitest";
import { verifyReleaseBuildRef } from "./verify-release-build-ref.mjs";

const releaseCommit = "a".repeat(40);

describe("verifyReleaseBuildRef", () => {
  it("accepts a workflow build from the release tag commit", () => {
    expect(() =>
      verifyReleaseBuildRef(releaseCommit, releaseCommit),
    ).not.toThrow();
  });

  it("rejects a workflow build from another selected ref", () => {
    expect(() => verifyReleaseBuildRef(releaseCommit, "b".repeat(40))).toThrow(
      /workflow built/,
    );
  });

  it("rejects values that are not full commit SHAs", () => {
    expect(() => verifyReleaseBuildRef("v2.4.0", releaseCommit)).toThrow(
      /full commit SHAs/,
    );
  });
});
