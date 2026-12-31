import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Transactions from "./Transactions";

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
  shown: [] as { id: string }[],
  showOnly: (() => {}) as (field: string, value: string) => void,
  setVendors: vi.fn(),
  setAccounts: vi.fn(),
  setCategories: vi.fn(),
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
    setSelectedVendors: mocks.setVendors,
    setSelectedAccounts: mocks.setAccounts,
    setSelectedCategories: mocks.setCategories,
    setSelectedSubCategories: vi.fn(),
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
  default: (props: {
    transactions: { id: string }[];
    onShowOnly: typeof mocks.showOnly;
  }) => {
    mocks.shown = props.transactions;
    mocks.showOnly = props.onShowOnly;
    return null;
  },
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

const show = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Transactions />
    </MemoryRouter>,
  );
const shownIds = () => mocks.shown.map((row) => row.id).sort();

describe("Show on the added toast", () => {
  beforeEach(() => {
    mocks.transactions = [
      tx("a", "Bakery"),
      tx("b", "Grocer"),
      { ...tx("c", "Savings", "Transfer"), transfer_id: "t1" },
      { ...tx("d", "Checking", "Transfer"), transfer_id: "t1" },
    ];
  });

  it("lists only that transaction until the reference filter is cleared", async () => {
    show("/transactions?id=b");
    expect(shownIds()).toEqual(["b"]);
    expect(screen.getByText("Filtered by reference")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Clear reference filter" }),
    );
    expect(shownIds()).toEqual(["a", "b", "c", "d"]);
    expect(screen.queryByText("Filtered by reference")).not.toBeInTheDocument();
  });

  it("shows both sides of a transfer", () => {
    show("/transactions?id=c");
    expect(shownIds()).toEqual(["c", "d"]);
  });
});

describe("Show only this", () => {
  // Filters hold the slug of a name; a plain name matches nothing.
  it("filters by the form of the name that the list compares", () => {
    show("/transactions");
    mocks.showOnly("vendor", "Corner Bakery");
    mocks.showOnly("account", "Joint Checking");
    mocks.showOnly("category", "Dining Out");
    expect(mocks.setVendors).toHaveBeenCalledWith(["corner-bakery"]);
    expect(mocks.setAccounts).toHaveBeenCalledWith(["joint-checking"]);
    expect(mocks.setCategories).toHaveBeenCalledWith(["dining-out"]);
  });
});
