import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { useTransactionPageActions } from "./useTransactionPageActions";

/* "Replace" from the Transactions page, against the real data provider. */

const provider = new LocalDataProvider();
const ledger = { id: "a", name: "Home", currency: "GBP" };
const toast = vi.fn();

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => provider,
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: ledger }),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    findTransferSuggestions: () => [],
    linkTransferPairs: vi.fn(),
    setOperationProgress: vi.fn(),
    invalidateAllData: vi.fn(),
  }),
}));
vi.mock("@/components/ui/use-toast", () => ({
  useToast: () => ({ toast }),
}));
vi.mock("@/hooks/useSafetyBackupWarning", () => ({
  useSafetyBackupWarning: () => vi.fn(),
}));

const payees = async () =>
  (await provider.getTransactions("a")).map((t) => t.vendor);

const runImport = async (
  rows: Record<string, unknown>[],
  removeUnused = false,
) => {
  const { result } = renderHook(() => useTransactionPageActions([]));
  await act(async () => {
    result.current.processImport(rows, {
      importMode: "replace",
      removeUnused,
    });
  });
};

beforeEach(async () => {
  vi.stubGlobal("__APP_VERSION__", "test");
  vi.clearAllMocks();
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
  await provider.addTransaction({
    user_id: "a",
    date: "2026-01-01",
    amount: -1,
    currency: "GBP",
    account: "Checking",
    vendor: "Old shop",
    category: "Old",
  });
  await provider.addScheduledTransaction({
    user_id: "a",
    date: "2026-12-15",
    amount: -1,
    currency: "GBP",
    account: "Checking",
    vendor: "Old shop",
    category: "Old",
    frequency: "Monthly",
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("Transactions page CSV import", () => {
  const row = {
    Date: "2026-03-01",
    Account: "Checking",
    Payee: "New shop",
    Category: "Food",
    Amount: "-5",
  };

  it("replaces transactions only, in the ledger's currency", async () => {
    await runImport([row]);

    await waitFor(async () => expect(await payees()).toEqual(["New shop"]));
    expect(await provider.getScheduledTransactions("a")).toHaveLength(1);
    expect((await provider.getTransactions("a"))[0].currency).toBe("GBP");
    expect(await provider.getVendorByName("Old shop", "a")).toBeDefined();
  });

  it("tidies when asked", async () => {
    await runImport([row], true);

    await waitFor(async () =>
      expect(await provider.getVendorByName("Old shop", "a")).toBeUndefined(),
    );
  });

  it("deletes nothing when no row is usable", async () => {
    await runImport([{ Account: "Checking" }]);

    await waitFor(() => expect(toast).toHaveBeenCalled());
    expect(await payees()).toEqual(["Old shop"]);
  });
});

describe("Transactions page CSV import history", () => {
  it("records a replacing import without undo", async () => {
    await runImport([
      {
        Date: "2026-03-01",
        Account: "Checking",
        Payee: "New shop",
        Category: "Food",
        Amount: "-5",
      },
    ]);

    await waitFor(async () =>
      expect(await provider.listChangeRuns("a")).toMatchObject([
        {
          action: "csv_import",
          outcome: "changed",
          removed_count: 1,
          undoable: false,
        },
      ]),
    );
  });
});
