import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { encryptData } from "@/utils/crypto";
import { showError } from "@/utils/toast";
import { useBackupImport } from "@/hooks/useBackupImport";

/* The whole backup import: file, password, one window, then the writes. */

const provider = new LocalDataProvider();
const onImported = vi.fn();

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => provider,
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

    await waitFor(() => expect(onImported).toHaveBeenCalledWith(false));
    expect(await ledgerNames()).toEqual(["Family", "Family (01)", "Mine"]);
  });

  it("replaces everything when Reset Current Data is ticked", async () => {
    const user = await open();
    await user.click(
      await screen.findByRole("checkbox", { name: "Reset Current Data" }),
    );
    expect(screen.getByText("Replaces all current data.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Import" }));

    await waitFor(() => expect(onImported).toHaveBeenCalledWith(true));
    expect(await ledgerNames()).toEqual(["Family"]);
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
      screen.queryByRole("checkbox", { name: "Reset Current Data" }),
    ).toBeNull();
  });

  it("shows an error and no window for a wrong password", async () => {
    const user = await open(await encryptData(backup, "right"));
    await user.type(await screen.findByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Decrypt & Import" }));

    await waitFor(() => expect(showError).toHaveBeenCalled());
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("shows an error for a file that is not a backup", async () => {
    await open("{}");
    await waitFor(() => expect(showError).toHaveBeenCalled());
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
