import { describe, it, expect, beforeEach, afterEach } from "vitest";
import path from "path";
import fs from "fs";
import os from "os";
import {
  loadAuthorizedFolders,
  saveAuthorizedFolders,
  isFolderAuthorized,
  isDeletableBillFile,
  isSyncDirAuthorized,
} from "../../electron/security";

const TEST_CONFIG_PATH = path.join(
  os.tmpdir(),
  `backup-config-${Date.now()}.json`,
);

describe("Electron Security Logic", () => {
  beforeEach(() => {
    // Ensure clean state
    if (fs.existsSync(TEST_CONFIG_PATH)) {
      fs.unlinkSync(TEST_CONFIG_PATH);
    }
  });

  afterEach(() => {
    // Cleanup
    if (fs.existsSync(TEST_CONFIG_PATH)) {
      fs.unlinkSync(TEST_CONFIG_PATH);
    }
  });

  it("should save and load authorized folders correctly", () => {
    const folders = new Set<string>();
    folders.add(path.normalize("/test/path/1"));
    folders.add(path.normalize("/test/path/2"));

    saveAuthorizedFolders(TEST_CONFIG_PATH, folders);

    const loaded = loadAuthorizedFolders(TEST_CONFIG_PATH);
    expect(loaded.has(path.normalize("/test/path/1"))).toBe(true);
    expect(loaded.has(path.normalize("/test/path/2"))).toBe(true);
    expect(loaded.size).toBe(2);
  });

  it("should return empty set if config file does not exist", () => {
    const loaded = loadAuthorizedFolders(TEST_CONFIG_PATH);
    expect(loaded.size).toBe(0);
  });

  it("should validate authorized folders correctly", () => {
    const folders = new Set<string>();
    const authorizedPath = path.normalize("/authorized/path");
    folders.add(authorizedPath);

    expect(isFolderAuthorized(authorizedPath, folders)).toBe(true);
    expect(isFolderAuthorized("/unauthorized/path", folders)).toBe(false);
  });
});

describe("isSyncDirAuthorized", () => {
  const folders = new Set<string>([path.normalize("/data/sync")]);

  it("accepts an authorised folder and its bills subfolder only", () => {
    expect(isSyncDirAuthorized("/data/sync", folders)).toBe(true);
    expect(isSyncDirAuthorized("/data/sync/bills", folders)).toBe(true);
  });

  it("refuses other names, deeper folders and traversal", () => {
    expect(isSyncDirAuthorized("/data/sync/other", folders)).toBe(false);
    expect(isSyncDirAuthorized("/data/sync/bills/deeper", folders)).toBe(false);
    expect(isSyncDirAuthorized("/data/sync/../bills", folders)).toBe(false);
    expect(isSyncDirAuthorized("/etc/bills", folders)).toBe(false);
    expect(isSyncDirAuthorized("", folders)).toBe(false);
  });
});

describe("isDeletableBillFile", () => {
  const folders = new Set([path.normalize("/sync")]);

  it("allows a bill file in an authorised folder or its bills subfolder", () => {
    expect(isDeletableBillFile("/sync/bills/vm-bill-a1.json", folders)).toBe(
      true,
    );
    expect(isDeletableBillFile("/sync/vm-bill-a1.json", folders)).toBe(true);
  });

  it("refuses every other file, folder and path", () => {
    for (const bad of [
      "/sync/ledger.json",
      "/sync/bills",
      "/sync/bills/notes.json",
      "/sync/bills/vm-bill-a1.json/../../ledger.json",
      "/sync/other/vm-bill-a1.json",
      "/sync/bills/deeper/vm-bill-a1.json",
      "/elsewhere/vm-bill-a1.json",
      "/sync/../elsewhere/vm-bill-a1.json",
      "vm-bill-a1.json",
      "",
      undefined,
      ["/sync/vm-bill-a1.json"],
    ]) {
      expect(isDeletableBillFile(bad, folders)).toBe(false);
    }
  });
});
