import { describe, it, expect, vi, afterEach } from "vitest";
import { deleteWebFile, readWebFile, writeWebFile } from "./fs-web";
import {
  deleteElectronFile,
  readElectronFile,
  writeElectronFile,
} from "./fs-electron";
import { deleteSyncBillFile } from "./fs-adapter";
import { requireBillFile, requireSyncSubfolder } from "./syncSubfolders";

/** A tiny in-memory directory handle with the calls the adapter uses. */
interface FakeDir {
  files: Map<string, string>;
  dirs: Map<string, FakeDir>;
  getDirectoryHandle: ReturnType<typeof vi.fn>;
  getFileHandle: ReturnType<typeof vi.fn>;
  removeEntry: ReturnType<typeof vi.fn>;
}

const makeDir = (): FakeDir => {
  const files = new Map<string, string>();
  const dirs = new Map<string, FakeDir>();
  const handle: FakeDir = {
    files,
    dirs,
    getDirectoryHandle: vi.fn(async (name: string, o: { create: boolean }) => {
      if (!dirs.has(name)) {
        if (!o.create)
          throw Object.assign(new Error("nf"), { name: "NotFoundError" });
        dirs.set(name, makeDir());
      }
      return dirs.get(name)!;
    }),
    removeEntry: vi.fn(async (name: string) => {
      if (!files.delete(name))
        throw Object.assign(new Error("nf"), { name: "NotFoundError" });
    }),
    getFileHandle: vi.fn(async (name: string, o: { create: boolean }) => {
      if (!files.has(name) && !o.create)
        throw Object.assign(new Error("nf"), { name: "NotFoundError" });
      return {
        getFile: async () => ({ text: async () => files.get(name)! }),
        createWritable: async () => ({
          write: async (c: string) => files.set(name, c),
          close: async () => {},
        }),
      };
    }),
  };
  return handle;
};

describe("web adapter subfolder", () => {
  it("writes into bills/ and reads it back", async () => {
    const root = makeDir();
    await writeWebFile(root as never, "vm-bill-1.json", "x", "bills");
    expect(root.files.size).toBe(0);
    expect(root.dirs.get("bills")!.files.get("vm-bill-1.json")).toBe("x");
    expect(await readWebFile(root as never, "vm-bill-1.json", "bills")).toBe(
      "x",
    );
  });

  it("reading a missing bills folder fails without creating it", async () => {
    const root = makeDir();
    await expect(
      readWebFile(root as never, "a.json", "bills"),
    ).rejects.toThrow();
    expect(root.dirs.size).toBe(0);
  });

  it("deletes a bill file, and is fine when it or the folder is gone", async () => {
    const root = makeDir();
    await deleteWebFile(root as never, "vm-bill-1.json", "bills");
    expect(root.dirs.size).toBe(0);
    await writeWebFile(root as never, "vm-bill-1.json", "x", "bills");
    await writeWebFile(root as never, "vm-bill-2.json", "y", "bills");
    await deleteWebFile(root as never, "vm-bill-1.json", "bills");
    await deleteWebFile(root as never, "vm-bill-1.json", "bills");
    expect([...root.dirs.get("bills")!.files.keys()]).toEqual([
      "vm-bill-2.json",
    ]);
  });

  it("refuses to delete anything but a bill file", async () => {
    const root = makeDir();
    await writeWebFile(root as never, "ledger.json", "x");
    await expect(
      deleteSyncBillFile(root as never, "ledger.json"),
    ).rejects.toThrow();
    await expect(deleteWebFile(root as never, "ledger.json")).rejects.toThrow();
    expect(root.files.has("ledger.json")).toBe(true);
  });

  it("refuses other subfolder names", async () => {
    const root = makeDir();
    await expect(
      writeWebFile(root as never, "a.json", "x", "../x" as never),
    ).rejects.toThrow();
  });
});

describe("electron adapter subfolder", () => {
  afterEach(() => {
    delete (window as unknown as { electron?: unknown }).electron;
  });

  it("joins path, bills and the file name", async () => {
    const electron = {
      joinPath: vi.fn(async (...p: string[]) => p.join("/")),
      readFile: vi.fn(async () => "y"),
      writeFile: vi.fn(async () => {}),
    };
    (window as unknown as { electron: unknown }).electron = electron;
    await writeElectronFile("/sync", "vm-bill-1.json", "x", "bills");
    expect(electron.writeFile).toHaveBeenCalledWith(
      "/sync/bills/vm-bill-1.json",
      "x",
    );
    await readElectronFile("/sync", "vm-bill-1.json", "bills");
    expect(electron.readFile).toHaveBeenCalledWith(
      "/sync/bills/vm-bill-1.json",
    );
    await writeElectronFile("/sync", "ledger.json", "z");
    expect(electron.writeFile).toHaveBeenLastCalledWith(
      "/sync/ledger.json",
      "z",
    );
    await expect(
      writeElectronFile("/sync", "a.json", "x", ".." as never),
    ).rejects.toThrow();
  });
});

describe("electron adapter delete", () => {
  afterEach(() => {
    delete (window as unknown as { electron?: unknown }).electron;
  });

  it("asks the main process for one bill file only", async () => {
    const electron = {
      joinPath: vi.fn(async (...p: string[]) => p.join("/")),
      deleteBillFile: vi.fn(async () => {}),
    };
    (window as unknown as { electron: unknown }).electron = electron;
    await deleteElectronFile("/sync", "vm-bill-1.json", "bills");
    expect(electron.deleteBillFile).toHaveBeenCalledExactlyOnceWith(
      "/sync/bills/vm-bill-1.json",
    );
    await expect(deleteElectronFile("/sync", "ledger.json")).rejects.toThrow();
    expect(electron.deleteBillFile).toHaveBeenCalledTimes(1);
  });
});

describe("requireBillFile", () => {
  it("accepts only a bill's own file name", () => {
    expect(requireBillFile("vm-bill-0a6236d0-5fb7.json")).toBe(
      "vm-bill-0a6236d0-5fb7.json",
    );
    for (const bad of [
      "ledger.json",
      "vm-bill-.json",
      "vm-bill-1.json.exe",
      "vm-bill-1.json\n",
      "vm-bill-../ledger.json",
      "bills/vm-bill-1.json",
    ]) {
      expect(() => requireBillFile(bad)).toThrow();
    }
  });
});

describe("requireSyncSubfolder", () => {
  it("accepts only bills", () => {
    expect(requireSyncSubfolder("bills")).toBe("bills");
    for (const bad of ["", "Bills", "bills/", "a/b", "..", "."]) {
      expect(() => requireSyncSubfolder(bad)).toThrow();
    }
  });
});
