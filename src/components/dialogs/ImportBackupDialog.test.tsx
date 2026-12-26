import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { encryptData } from "@/utils/crypto";
import { showError, showSuccess } from "@/utils/toast";
import { CURRENCIES_CHANGED_EVENT } from "@/api/currencySettings";
import { useBackupImport } from "@/hooks/useBackupImport";

/* The whole backup import: file, password, one window, then the writes. */

const provider = new LocalDataProvider();
const onImported = vi.fn();

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => provider,
}));
const warnSafetyCopy = vi.fn();
vi.mock("@/hooks/useSafetyBackupWarning", () => ({
  useSafetyBackupWarning: () => warnSafetyCopy,
}));
const { off, syncing, getStatus, booksReplaced, notifyChange } = vi.hoisted(
  () => {
    const off = { state: "off" };
    return {
      off,
      syncing: { state: "idle", lastSyncedAt: null },
      getStatus: vi.fn((): object => off),
      booksReplaced: vi.fn(),
      notifyChange: vi.fn(),
    };
  },
);
vi.mock("@/utils/continuitySync", async (original) => ({
  ...(await original<object>()),
  continuitySync: {
    getStatus,
    subscribe: () => () => {},
    booksReplaced,
    notifyChange,
  },
}));
vi.mock("@/utils/toast", () => ({
  showSuccess: vi.fn(),
  showError: vi.fn(),
}));

const Harness = ({ content }: { content: string }) => {
  const { importFile, backupImportDialogs } = useBackupImport(onImported);
  return (
    <>
      <button onClick={() => void importFile(new File([content], "b.json"))}>
        choose
      </button>
      {backupImportDialogs}
    </>
  );
};

const ledgerNames = async () =>
  (await provider.getLedgers()).map((l) => l.name).sort();

let backup: string;

const open = async (content = backup) => {
  const user = userEvent.setup();
  render(<Harness content={content} />);
  await user.click(screen.getByText("choose"));
  return user;
};

beforeEach(async () => {
  vi.stubGlobal("__APP_VERSION__", "test");
  vi.clearAllMocks();
  localStorage.clear();
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
  await provider.addLedger({ name: "Family", currency: "EUR" });
  backup = JSON.stringify(await provider.exportData());
  await provider.addLedger({ name: "Mine", currency: "EUR" });
});
afterEach(() => vi.unstubAllGlobals());

describe("backup import", () => {
  it("writes nothing until Import, and Cancel writes nothing", async () => {
    const user = await open();
    expect(
      await screen.findByText("Adds 1 ledger. Yours stay."),
    ).toBeInTheDocument();
    expect(await ledgerNames()).toEqual(["Family", "Mine"]);

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(await ledgerNames()).toEqual(["Family", "Mine"]);
    expect(await provider.listSafetyBackups()).toHaveLength(0);
  });

  it("adds ledgers and keeps existing ones by default", async () => {
    const user = await open();
    await user.click(await screen.findByRole("button", { name: "Import" }));

    await waitFor(() =>
      expect(onImported).toHaveBeenCalledWith(false, expect.any(Array)),
    );
    expect(await ledgerNames()).toEqual(["Family", "Family (01)", "Mine"]);
  });

  it("replaces everything when Reset Current Data is ticked", async () => {
    const user = await open();
    await user.click(
      await screen.findByRole("checkbox", { name: "Reset current data" }),
    );
    expect(screen.getByText("Replaces all current data.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Import" }));

    // No backup folder yet: nothing is replaced until the person answers.
    const skip = await screen.findByRole("button", {
      name: "Continue without a backup file",
    });
    expect(await ledgerNames()).toEqual(["Family", "Mine"]);
    await user.click(skip);

    await waitFor(() =>
      expect(onImported).toHaveBeenCalledWith(true, expect.any(Array)),
    );
    expect(await ledgerNames()).toEqual(["Family"]);
    expect(booksReplaced).toHaveBeenCalledOnce();
  });

  it("tells sync about added ledgers, without claiming they replace the rest", async () => {
    const user = await open();
    await user.click(await screen.findByRole("button", { name: "Import" }));

    await waitFor(() => expect(onImported).toHaveBeenCalled());
    expect(notifyChange).toHaveBeenCalledOnce();
    expect(booksReplaced).not.toHaveBeenCalled();
  });

  it("says a reset reaches the other devices while syncing", async () => {
    getStatus.mockReturnValue(syncing);
    const user = await open();
    await user.click(
      await screen.findByRole("checkbox", { name: "Reset current data" }),
    );
    expect(
      screen.getByText(/here and on the devices you sync with/),
    ).toBeInTheDocument();
    getStatus.mockReturnValue(off);
  });

  const importWithTidyUp = async () => {
    const user = await open();
    await user.click(
      await screen.findByRole("checkbox", {
        name: "Remove unused payees & categories",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Import" }));
    await waitFor(() => expect(onImported).toHaveBeenCalled());
  };

  it("says the import worked when only the tidy-up failed", async () => {
    const failure = vi
      .spyOn(provider, "removeUnusedEntities")
      .mockRejectedValue(new Error("locked"));

    await importWithTidyUp();

    expect(showSuccess).toHaveBeenCalledWith(
      "Import complete. Ledgers: 1. Transactions: 0.",
    );
    expect(showError).toHaveBeenCalledWith("Imported, but the tidy-up failed.");
    expect(await ledgerNames()).toHaveLength(3);
    failure.mockRestore();
  });

  it("warns when no safety copy could be made", async () => {
    const failure = vi
      .spyOn(provider, "saveSafetyBackup")
      .mockRejectedValue(new Error("full"));
    const user = await open();

    await user.click(await screen.findByRole("button", { name: "Import" }));

    await waitFor(() => expect(warnSafetyCopy).toHaveBeenCalledWith(false));
    failure.mockRestore();
  });

  it("hands over its messages and announces new currencies", async () => {
    const announced = vi.fn();
    window.addEventListener(CURRENCIES_CHANGED_EVENT, announced);

    await importWithTidyUp();

    expect(onImported).toHaveBeenCalledWith(false, [
      "Import complete. Ledgers: 1. Transactions: 0.",
    ]);
    expect(announced).toHaveBeenCalled();
    window.removeEventListener(CURRENCIES_CHANGED_EVENT, announced);
  });

  it("says when the file is from another app version", async () => {
    await open(
      JSON.stringify({
        appVersion: "0.1",
        schemaVersion: 1,
        data: JSON.parse(backup),
      }),
    );
    expect(
      await screen.findByText("Made by another app version."),
    ).toBeInTheDocument();
  });

  it("offers no reset for a file that lists no ledgers", async () => {
    await open(JSON.stringify({ transactions: [] }));
    expect(
      await screen.findByText("Adds 1 ledger. Yours stay."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "Reset current data" }),
    ).toBeNull();
  });

  it("shows an error and no window for a wrong password", async () => {
    const user = await open(await encryptData(backup, "right"));
    await user.type(await screen.findByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Decrypt & import" }));

    await waitFor(() => expect(showError).toHaveBeenCalled());
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("shows an error for a file that is not a backup", async () => {
    await open("{}");
    await waitFor(() => expect(showError).toHaveBeenCalled());
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
