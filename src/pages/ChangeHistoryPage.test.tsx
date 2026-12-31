import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { recordChanges } from "@/utils/changeHistory";
import ChangeHistoryPage from "./ChangeHistoryPage";

const provider = new LocalDataProvider();
const toast = vi.fn();
const triggerExport = vi.fn();

vi.mock("@/hooks/useContinuitySync", () => ({
  useContinuitySync: () => ({ triggerExport }),
}));

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => provider,
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "l1", currency: "EUR" } }),
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({ formatCurrency: (n: number) => `EUR ${n}` }),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({ invalidateAllData: vi.fn() }),
}));
vi.mock("@/components/ui/use-toast", () => ({
  useToast: () => ({ toast }),
}));
vi.mock("@/components/dialogs/AddEditTransactionDialog", () => ({
  default: (props: {
    isOpen: boolean;
    transactionToEdit?: { vendor: string };
  }) =>
    props.isOpen ? <div>editing {props.transactionToEdit?.vendor}</div> : null,
}));

const open = (path = "/change-history") =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <ChangeHistoryPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

/** A categorize run over one transaction. */
const categorized = async (vendor: string) => {
  const added = await provider.addTransaction({
    user_id: "l1",
    date: "2026-01-15",
    amount: -10,
    currency: "EUR",
    account: "Checking",
    vendor,
    category: "Uncategorized",
  });
  const { runId } = await recordChanges(
    provider,
    { ledgerId: "l1", action: "categorize", sources: { [added.id]: "ai" } },
    () => provider.updateTransaction({ ...added, category: "Food" }),
  );
  return { id: added.id, runId: runId! };
};

beforeEach(async () => {
  toast.mockReset();
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
});

describe("Change history", () => {
  it("says when there is nothing yet", async () => {
    open();
    expect(
      await screen.findByText(/No changes in this ledger yet/),
    ).toBeInTheDocument();
  });

  it("shows a run saved while the page is already open, without leaving it", async () => {
    open();
    expect(
      await screen.findByText(/No changes in this ledger yet/),
    ).toBeInTheDocument();
    // A cleanup finishes elsewhere (Remove duplicates, categorize, ...).
    await categorized("Fresh");
    expect(await screen.findByText(/Categorize missing/)).toBeInTheDocument();
  });

  it("lists runs newest first and opens one", async () => {
    await categorized("Alpha");
    await provider.saveChangeRun({
      ledger_id: "l1",
      action: "link_transfers",
      outcome: "changed",
      rows: [],
      removed_count: 0,
      undoable: false,
    });
    open();
    const runs = await screen.findAllByRole("button", {
      name: /Categorize missing|Detect transfers/,
    });
    expect(runs[0]).toHaveTextContent("Detect transfers");
    await userEvent.click(runs[1]);
    expect(await screen.findByText("Alpha")).toBeInTheDocument();
  });

  it("shows before, after and source, and opens the transaction", async () => {
    const { runId } = await categorized("Alpha");
    open(`/change-history?run=${runId}`);
    const row = await screen.findByRole("button", { name: /Alpha/ });
    expect(row).toHaveTextContent("Uncategorized → Food");
    expect(row).toHaveTextContent("From AI");
    await userEvent.click(row);
    expect(await screen.findByText("editing Alpha")).toBeInTheDocument();
  });

  it("undoes a row after confirmation and reports it", async () => {
    const { id, runId } = await categorized("Alpha");
    open(`/change-history?run=${runId}`);
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Undo changes" }),
    );
    await waitFor(async () =>
      expect((await provider.getTransactionById(id))!.category).toBe(
        "Uncategorized",
      ),
    );
    // The data is written before the screen reports it, so wait for the report.
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ description: "Undone: 1. Skipped: 0." }),
      ),
    );
    expect(await screen.findByText("Undone")).toBeInTheDocument();
    expect(triggerExport).toHaveBeenCalled();
  });

  it("undoes the whole run", async () => {
    const { id, runId } = await categorized("Alpha");
    open(`/change-history?run=${runId}`);
    await userEvent.click(
      await screen.findByRole("button", { name: "Undo all" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Undo changes" }),
    );
    await waitFor(async () =>
      expect((await provider.getTransactionById(id))!.category).toBe(
        "Uncategorized",
      ),
    );
  });

  it("points a tidy-up import, with nothing removed, to safety copies", async () => {
    const run = await provider.saveChangeRun({
      ledger_id: "l1",
      action: "csv_import",
      outcome: "changed",
      rows: [
        {
          transaction_id: "x",
          kind: "added",
          date: "2026-01-15",
          vendor: "Alpha",
          account: "Checking",
          amount: -1,
          currency: "EUR",
        },
      ],
      removed_count: 0,
      undoable: false,
    });
    open(`/change-history?run=${run.id}`);
    expect(
      await screen.findByRole("link", { name: "Open safety copies" }),
    ).toBeInTheDocument();
  });

  it("points to safety copies when a run cannot be undone", async () => {
    const run = await provider.saveChangeRun({
      ledger_id: "l1",
      action: "csv_import",
      outcome: "changed",
      rows: [],
      removed_count: 3,
      undoable: false,
    });
    open(`/change-history?run=${run.id}`);
    expect(await screen.findByText(/Removed: 3/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open safety copies" }),
    ).toHaveAttribute("href", "/backup");
    expect(screen.queryByRole("button", { name: "Undo all" })).toBeNull();
  });
});
