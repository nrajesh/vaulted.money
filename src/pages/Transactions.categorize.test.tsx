import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Transactions from "./Transactions";
import { AiConsentDialog } from "@/components/dialogs/AiConsentDialog";
import { clearAiConsent } from "@/utils/aiConsent";

const mocks = vi.hoisted(() => ({
  toast: vi.fn(),
  updateTransaction: vi.fn(),
  saveChangeRun: vi.fn(),
  transactions: [] as Record<string, unknown>[],
  provider: {
    id: "p1",
    name: "thinkingmachines",
    type: "CUSTOM",
    baseUrl: "https://ai.example/v1",
    isDefault: true,
  },
  dataProvider: {} as Record<string, unknown>,
  link: vi.fn(),
}));

vi.mock("@/components/attachments/BatchScanDialog", () => ({
  BatchScanDialog: () => null,
}));
vi.mock("@/components/attachments/useDropAttachment", () => ({
  useDropAttachment: () => ({ dropFile: () => {}, confirmDialog: null }),
}));
vi.mock("@/components/ui/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
  toast: mocks.toast,
}));
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => mocks.dataProvider,
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "l1", name: "L", currency: "EUR" } }),
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    selectedCurrency: "EUR",
    formatCurrency: String,
  }),
}));
vi.mock("@/contexts/TransactionsContext", () => {
  const empty: never[] = [];
  const noop = vi.fn();
  return {
    useTransactions: () => ({
      transactions: mocks.transactions,
      scheduledTransactions: empty,
      accounts: empty,
      vendors: empty,
      categories: empty,
      subCategories: empty,
      updateTransaction: mocks.updateTransaction,
      setOperationProgress: noop,
      invalidateAllData: noop,
      missedPayments: [],
    }),
  };
});
vi.mock("@/hooks/transactions/useTransactionFilters", () => ({
  useTransactionFilters: () => ({
    selectedAccounts: [],
    selectedCategories: [],
    selectedSubCategories: [],
    selectedVendors: [],
  }),
}));
vi.mock("@/hooks/transactions/useTransactionPageActions", () => ({
  useTransactionPageActions: () => ({
    fileInputRef: { current: null },
    mappingDialogState: { isOpen: false, file: null },
    transferReview: { isOpen: false, pairs: [] },
    handleLinkSuggestedTransfers: mocks.link,
    missingCurrencyAccounts: [],
  }),
}));
vi.mock("@/utils/safetyBackup", () => ({
  withSafetyBackup: async (
    _dp: unknown,
    _options: unknown,
    run: () => Promise<unknown>,
  ) => ({ result: await run(), backedUp: true }),
}));
vi.mock("@/components/transactions/TransactionTable", () => ({
  default: () => null,
}));
vi.mock("@/components/filters/SearchFilterBar", () => ({
  SearchFilterBar: () => null,
}));
vi.mock("@/components/dialogs/AddEditTransactionDialog", () => ({
  default: () => null,
}));
vi.mock(
  "@/components/scheduled-transactions/AddEditScheduledTransactionDialog",
  () => ({ AddEditScheduledTransactionDialog: () => null }),
);
vi.mock("@/components/transactions/CSVMappingDialog", () => ({
  default: () => null,
}));
vi.mock("@/components/help/FeatureHint", () => ({ FeatureHint: () => null }));

const tx = (id: string, vendor: string, category = "Uncategorized") => ({
  id,
  user_id: "l1",
  date: "2026-11-20",
  account: "Checking",
  vendor,
  category,
  amount: -10,
  currency: "EUR",
});

const aiReplies = (content: unknown) =>
  vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify(content) } }],
    }),
  });

const categorizeMissing = async () => {
  render(
    <MemoryRouter>
      <Transactions />
      <AiConsentDialog />
    </MemoryRouter>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: /actions/i }),
  );
  await userEvent.click(await screen.findByText("Categorize missing"));
};

const toastTitles = () => mocks.toast.mock.calls.map(([call]) => call.title);

describe("Categorize missing", () => {
  beforeEach(() => {
    localStorage.clear();
    clearAiConsent();
    localStorage.setItem("vaulted.aiFeatures", "on");
    mocks.toast.mockReset();
    mocks.updateTransaction.mockReset();
    mocks.saveChangeRun.mockReset();
    mocks.saveChangeRun.mockResolvedValue({ id: "run-1" });
    mocks.transactions = [tx("1", "Alpha")];
    mocks.dataProvider = {
      getAIProviders: async () => [mocks.provider],
      // The stored copy follows the writes, as the history compares the two.
      getTransactions: vi.fn(async () =>
        mocks.transactions.map((row) => {
          const write = mocks.updateTransaction.mock.calls.find(
            ([updated]) => updated.id === row.id,
          );
          return write ? write[0] : row;
        }),
      ),
      saveChangeRun: mocks.saveChangeRun,
    };
  });

  it("sends and applies in one go after first-time consent", async () => {
    const fetchMock = aiReplies({ Alpha: { categoryName: "Food" } });
    vi.stubGlobal("fetch", fetchMock);
    await categorizeMissing();
    await userEvent.click(await screen.findByRole("button", { name: "Allow" }));
    await waitFor(() =>
      expect(mocks.updateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ id: "1", category: "Food" }),
      ),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: expect.stringContaining("Sent to AI: 1."),
      }),
    );
    expect(mocks.saveChangeRun).toHaveBeenCalledTimes(1);
    expect(mocks.saveChangeRun.mock.calls[0][0]).toMatchObject({
      ledger_id: "l1",
      action: "categorize",
      outcome: "changed",
      provider: "thinkingmachines",
      rows: [{ transaction_id: "1", source: "ai" }],
    });
  });

  it("records a declined consent as cancelled", async () => {
    await categorizeMissing();
    await userEvent.click(
      await screen.findByRole("button", { name: "Don’t allow" }),
    );
    await waitFor(() =>
      expect(mocks.saveChangeRun).toHaveBeenCalledWith(
        expect.objectContaining({ outcome: "cancelled", rows: [] }),
      ),
    );
  });

  it.each([
    ["an empty answer", {}],
    ["a wrapped answer", { results: { Alpha: { categoryName: "Food" } } }],
    ["a re-spaced name", { " alpha ": { categoryName: "Food" } }],
  ])("copes with %s", async (_label, content) => {
    vi.stubGlobal("fetch", aiReplies(content));
    await categorizeMissing();
    await userEvent.click(await screen.findByRole("button", { name: "Allow" }));
    await waitFor(() => expect(toastTitles().length).toBeGreaterThan(0));
    if (_label === "an empty answer") {
      expect(toastTitles()).toContain("No changes");
    } else {
      expect(mocks.updateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ category: "Food" }),
      );
    }
  });

  it("reports a failed AI call even when history matched, with Retry", async () => {
    mocks.transactions = [
      tx("1", "Alpha"),
      tx("2", "Beta"),
      tx("3", "Beta", "Fuel"),
    ];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Server Error",
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await categorizeMissing();
    await userEvent.click(await screen.findByRole("button", { name: "Allow" }));
    await waitFor(() =>
      expect(mocks.updateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ id: "2", category: "Fuel" }),
      ),
    );
    await waitFor(() =>
      expect(toastTitles()).toContain("Categorization failed"),
    );
    const failure = mocks.toast.mock.calls.find(
      ([call]) => call.title === "Categorization failed",
    )![0];
    render(<MemoryRouter>{failure.description}</MemoryRouter>);
    expect(screen.getByText(/is having problems/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  /** Money moved to savings, entered twice, and one ordinary purchase. */
  const withATransfer = () => {
    mocks.transactions = [
      { ...tx("1", "Savings"), amount: -50 },
      { ...tx("2", "Checking"), account: "Savings", amount: 50 },
      tx("3", "Alpha"),
    ];
  };
  const sentNames = (fetchMock: ReturnType<typeof aiReplies>) =>
    String(fetchMock.mock.calls[0][1].body);

  it("offers likely transfers first, and leaves linked ones out", async () => {
    withATransfer();
    const fetchMock = aiReplies({ Alpha: { categoryName: "Food" } });
    vi.stubGlobal("fetch", fetchMock);
    await categorizeMissing();
    expect(fetchMock).not.toHaveBeenCalled();
    await userEvent.click(
      await screen.findByRole("checkbox", { name: /^Link / }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Link 1 selected" }),
    );
    await userEvent.click(await screen.findByRole("button", { name: "Allow" }));
    await waitFor(() => expect(mocks.updateTransaction).toHaveBeenCalled());
    expect(mocks.link).toHaveBeenCalledTimes(1);
    expect(sentNames(fetchMock)).toContain("Alpha");
    expect(sentNames(fetchMock)).not.toContain("Savings");
    expect(mocks.updateTransaction).toHaveBeenCalledTimes(1);
  });

  it("categorizes everything when the transfers are skipped", async () => {
    withATransfer();
    const fetchMock = aiReplies({ Alpha: { categoryName: "Food" } });
    vi.stubGlobal("fetch", fetchMock);
    await categorizeMissing();
    await userEvent.click(
      await screen.findByRole("button", { name: "Continue without linking" }),
    );
    await userEvent.click(await screen.findByRole("button", { name: "Allow" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(mocks.link).not.toHaveBeenCalled();
    expect(sentNames(fetchMock)).toContain("Savings");
  });

  it("does nothing when the transfer window is just closed", async () => {
    withATransfer();
    const fetchMock = aiReplies({});
    vi.stubGlobal("fetch", fetchMock);
    await categorizeMissing();
    await screen.findByRole("button", { name: "Continue without linking" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
