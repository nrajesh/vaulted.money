#!/usr/bin/env node

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Fail a release upload if its tag and the workflow's selected ref differ. */
export function verifyReleaseBuildRef(releaseCommit, buildCommit) {
  const isCommitSha = (value) => /^[\da-f]{40}$/i.test(value);
  if (!isCommitSha(releaseCommit) || !isCommitSha(buildCommit)) {
    throw new Error("Release and build refs must resolve to full commit SHAs");
  }
  if (releaseCommit.toLowerCase() !== buildCommit.toLowerCase()) {
    throw new Error(
      `Release tag resolves to ${releaseCommit}, but this workflow built ${buildCommit}`,
    );
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  try {
    verifyReleaseBuildRef(process.argv[2] ?? "", process.argv[3] ?? "");
    console.log("Release tag and build ref point to the same commit.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
