import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import type { AttachmentInfo } from "@/types/dataProvider";
import { readBackup } from "@/utils/backupUtils";
import { useBackupBeforeReplace } from "./useBackupBeforeReplace";

/* A full backup file is written before anything replaces all books. */

const provider = new LocalDataProvider();
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => provider,
}));
vi.mock("@/utils/toast", () => ({ showSuccess: vi.fn(), showError: vi.fn() }));
const { store, pick, allowed, write, native } = vi.hoisted(() => ({
  store: new Map<string, unknown>(),
  pick: vi.fn(),
  allowed: vi.fn(),
  write: vi.fn(),
  native: vi.fn(() => false),
}));
vi.mock("idb-keyval", () => ({
  get: async (key: string) => store.get(key),
  set: async (key: string, value: unknown) => void store.set(key, value),
}));
vi.mock("@/utils/fs-adapter", () => ({
  selectSyncDirectory: pick,
  checkSyncPermission: allowed,
  writeSyncFile: write,
}));
vi.mock("@/utils/electron", () => ({ isElectron: () => true }));
vi.mock("@capacitor/core", async (original) => {
  const actual = await original<typeof import("@capacitor/core")>();
  return {
    ...actual,
    Capacitor: { ...actual.Capacitor, isNativePlatform: native },
  };
});

const replace = vi.fn();
const Harness = () => {
  const { backUpFirst, backupFirstDialog } = useBackupBeforeReplace();
  return (
    <>
      <button onClick={() => void backUpFirst(replace)}>go</button>
      {backupFirstDialog}
    </>
  );
};
const start = async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.click(screen.getByText("go"));
  return user;
};
const choose = () =>
  screen.findByRole("button", { name: "Choose folder and continue" });

beforeEach(async () => {
  vi.stubGlobal("__APP_VERSION__", "test");
  vi.resetAllMocks();
  native.mockReturnValue(false);
  allowed.mockResolvedValue(true);
  store.clear();
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
  await provider.addLedger({ name: "Mine", currency: "EUR" });
});

describe("backup before replacing everything", () => {
  it("asks for a folder first, saves there, and only then goes on", async () => {
    pick.mockResolvedValue("/backups");
    write.mockImplementation(async () => expect(replace).not.toBeCalled());
    const user = await start();
    const button = await choose();
    expect(replace).not.toHaveBeenCalled();

    await user.click(button);

    await waitFor(() => expect(replace).toHaveBeenCalledOnce());
    const [folder, name, content] = write.mock.calls[0];
    expect(folder).toBe("/backups");
    expect(name).toMatch(/^vaulted_money_before_change_[\d-]+\.json$/);
    expect(await readBackup(content)).toMatchObject({
      type: "ready",
      ledgerCount: 1,
    });
  });

  it("uses the same folder next time without asking", async () => {
    store.set("vaultedmoney_backup_folder", "/backups");
    await start();
    await waitFor(() => expect(replace).toHaveBeenCalledOnce());
    expect(write).toHaveBeenCalledOnce();
    expect(pick).not.toHaveBeenCalled();
  });

  it("uses the folder of a scheduled backup, encrypted like the schedule", async () => {
    vi.spyOn(provider, "getBackupConfigs").mockResolvedValueOnce([
      {
        id: "1",
        frequency: 1,
        isActive: true,
        nextBackup: "",
        path: "/scheduled",
        encrypted: true,
        passwordHash: "secret",
      },
    ]);
    await start();
    await waitFor(() => expect(replace).toHaveBeenCalledOnce());
    const [folder, name, content] = write.mock.calls[0];
    expect(folder).toBe("/scheduled");
    expect(name).toMatch(/\.lock$/);
    expect((await readBackup(content)).type).toBe("encrypted");
    expect((await readBackup(content, "secret")).type).toBe("ready");
  });

  it("asks again when the folder is gone, and replaces nothing", async () => {
    store.set("vaultedmoney_backup_folder", "/gone");
    write.mockRejectedValue(new Error("no such folder"));
    await start();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Nothing was changed",
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([
    ["a phone", new Error("pickDirectory canceled.")],
    ["a browser", new DOMException("The user aborted", "AbortError")],
  ])(
    "keeps asking when the folder window is closed on %s",
    async (_, error) => {
      pick.mockRejectedValue(error);
      const user = await start();
      await user.click(await choose());
      await waitFor(() => expect(pick).toHaveBeenCalled());
      expect(await choose()).toBeEnabled();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it("Cancel replaces nothing", async () => {
    const user = await start();
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(replace).not.toHaveBeenCalled();
  });

  it("does not ask Android's storage permission about a picked folder", async () => {
    native.mockReturnValue(true);
    allowed.mockResolvedValue(false);
    store.set("vaultedmoney_backup_folder", "content://folder");
    await start();
    await waitFor(() => expect(replace).toHaveBeenCalledOnce());
    expect(write).toHaveBeenCalledOnce();
  });

  it("goes straight on when there is nothing to lose", async () => {
    await db.ledgers.clear();
    await start();
    await waitFor(() => expect(replace).toHaveBeenCalledOnce());
    expect(write).not.toHaveBeenCalled();
  });

  it("keeps attached bills in the file", async () => {
    store.set("vaultedmoney_backup_folder", "/backups");
    vi.spyOn(provider, "exportAttachments").mockResolvedValueOnce([
      {
        info: {
          id: "a1",
          transaction_id: "t1",
          file_name: "bill.pdf",
          mime_type: "application/pdf",
          size: 3,
        } as unknown as AttachmentInfo,
        data: new Uint8Array([1, 2, 3]).buffer,
      },
    ]);
    await start();
    await waitFor(() => expect(write).toHaveBeenCalledOnce());
    const content = write.mock.calls[0][2];
    expect(typeof content).toBe("string");
    const result = await readBackup(new TextEncoder().encode(content));
    expect(result.type).toBe("ready");
    if (result.type === "ready") expect(result.attachments).toHaveLength(1);
  });
});
