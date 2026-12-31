import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  write: vi.fn(),
  read: vi.fn(),
  persist: vi.fn(),
  deleteBill: vi.fn(),
  writeFile: vi.fn(),
  stat: vi.fn(),
  deleteFile: vi.fn(),
  pickDirectory: vi.fn(),
  platform: { value: "ios" },
}));

vi.mock("@capacitor/core", () => ({
  Capacitor: { getPlatform: () => mocks.platform.value },
  registerPlugin: () => ({
    write: mocks.write,
    read: mocks.read,
    persist: mocks.persist,
    deleteBill: mocks.deleteBill,
  }),
}));
vi.mock("@capacitor/filesystem", () => ({
  Filesystem: {
    writeFile: mocks.writeFile,
    readFile: vi.fn(),
    stat: mocks.stat,
    deleteFile: mocks.deleteFile,
  },
  Directory: { Documents: "DOCUMENTS" },
  Encoding: { UTF8: "utf8" },
}));
vi.mock("@capawesome/capacitor-file-picker", () => ({
  FilePicker: { pickDirectory: mocks.pickDirectory },
}));

import {
  getCapacitorDirectoryHandle,
  deleteCapacitorFile,
  writeCapacitorFile,
  readCapacitorFile,
} from "./fs-capacitor";
import { folderLabel, packFolder, unpackFolder } from "@/lib/nativeFolder";

describe("iOS folder access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.platform.value = "ios";
  });

  it("keeps the bookmark with the picked folder on iOS", async () => {
    mocks.pickDirectory.mockResolvedValue({
      path: "file:///icloud/Vm/",
      bookmark: "QUJD",
    });
    const stored = await getCapacitorDirectoryHandle();
    expect(unpackFolder(stored)).toEqual({
      path: "file:///icloud/Vm/",
      bookmark: "QUJD",
    });
    expect(folderLabel(stored)).toBe("Vm");
  });

  it("keeps access to the folder on Android and writes through the plugin", async () => {
    mocks.platform.value = "android";
    mocks.pickDirectory.mockResolvedValue({ path: "content://x/tree/y" });
    const stored = await getCapacitorDirectoryHandle();
    expect(mocks.persist).toHaveBeenCalledWith({
      bookmark: "content://x/tree/y",
    });
    await writeCapacitorFile(stored, "b.lock", "data");
    expect(mocks.write).toHaveBeenCalledWith({
      bookmark: "content://x/tree/y",
      name: "b.lock",
      content: "data",
    });
  });

  it("writes through the native folder plugin when a bookmark exists", async () => {
    await writeCapacitorFile(
      packFolder("file:///a/", "QUJD"),
      "b.lock",
      "data",
    );
    expect(mocks.write).toHaveBeenCalledWith({
      bookmark: "QUJD",
      name: "b.lock",
      content: "data",
    });
    expect(mocks.writeFile).not.toHaveBeenCalled();
  });

  it("reads through the native folder plugin when a bookmark exists", async () => {
    mocks.read.mockResolvedValue({ content: "hello" });
    expect(await readCapacitorFile(packFolder("file:///a/", "QUJD"), "b")).toBe(
      "hello",
    );
  });

  it("still uses the Filesystem plugin for folders saved without a bookmark", async () => {
    await writeCapacitorFile("file:///old/", "b.lock", "data");
    expect(mocks.write).not.toHaveBeenCalled();
    expect(mocks.writeFile).toHaveBeenCalledWith(
      expect.objectContaining({ path: "file:///old//b.lock" }),
    );
  });
});

describe("bills subfolder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.platform.value = "ios";
  });

  it("passes the fixed subfolder to the native plugin", async () => {
    const stored = packFolder("file:///a/", "QUJD");
    await writeCapacitorFile(stored, "vm-bill-1.json", "x", "bills");
    expect(mocks.write).toHaveBeenCalledWith({
      bookmark: "QUJD",
      name: "vm-bill-1.json",
      content: "x",
      subfolder: "bills",
    });
    mocks.read.mockResolvedValue({ content: "y" });
    await readCapacitorFile(stored, "vm-bill-1.json", "bills");
    expect(mocks.read).toHaveBeenCalledWith({
      bookmark: "QUJD",
      name: "vm-bill-1.json",
      subfolder: "bills",
    });
  });

  it("puts the subfolder in the path for folders saved without a bookmark", async () => {
    await writeCapacitorFile("file:///old/", "vm-bill-1.json", "x", "bills");
    expect(mocks.writeFile).toHaveBeenCalledWith(
      expect.objectContaining({ path: "file:///old//bills/vm-bill-1.json" }),
    );
  });

  it("deletes a bill through the native plugin, or the Filesystem one", async () => {
    await deleteCapacitorFile(
      packFolder("file:///a/", "QUJD"),
      "vm-bill-1.json",
      "bills",
    );
    expect(mocks.deleteBill).toHaveBeenCalledWith({
      bookmark: "QUJD",
      name: "vm-bill-1.json",
      subfolder: "bills",
    });
    expect(mocks.deleteFile).not.toHaveBeenCalled();

    await deleteCapacitorFile("file:///old", "vm-bill-1.json", "bills");
    expect(mocks.deleteFile).toHaveBeenCalledExactlyOnceWith({
      path: "file:///old/bills/vm-bill-1.json",
    });
    // Already gone: nothing to do, and no error.
    mocks.stat.mockRejectedValueOnce(new Error("missing"));
    await deleteCapacitorFile("file:///old", "vm-bill-1.json", "bills");
    expect(mocks.deleteFile).toHaveBeenCalledTimes(1);
  });

  it("refuses to delete anything but a bill", async () => {
    await expect(
      deleteCapacitorFile(packFolder("file:///a/", "QUJD"), "ledger.json"),
    ).rejects.toThrow();
    expect(mocks.deleteBill).not.toHaveBeenCalled();
  });

  it("refuses any other subfolder name", async () => {
    const stored = packFolder("file:///a/", "QUJD");
    await expect(
      writeCapacitorFile(stored, "a.json", "x", "../etc" as never),
    ).rejects.toThrow();
    await expect(
      readCapacitorFile(stored, "a.json", "other" as never),
    ).rejects.toThrow();
    expect(mocks.write).not.toHaveBeenCalled();
  });
});

describe("folderLabel", () => {
  it("shows a phone folder by its name", () => {
    expect(
      folderLabel(
        packFolder(
          "file:///private/var/mobile/Library/Mobile%20Documents/Vault%20Backups/",
          "QUJD",
        ),
      ),
    ).toBe("Vault Backups");
  });
  it("leaves desktop paths alone", () => {
    expect(folderLabel("/Users/me/Backups")).toBe("/Users/me/Backups");
  });
});

describe("folder bookmarks stay on the device", () => {
  it("strips the bookmark from a schedule's path", async () => {
    const { withoutFolderBookmark } = await import("@/utils/folderBookmark");
    expect(
      withoutFolderBookmark({ path: packFolder("file:///a/", "QUJD"), id: 1 }),
    ).toEqual({ path: "file:///a/", id: 1 });
    const plain = { path: "/Users/me/Backups" };
    expect(withoutFolderBookmark(plain)).toBe(plain);
  });
});
