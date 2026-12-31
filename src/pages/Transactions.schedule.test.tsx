import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Transactions from "./Transactions";

/* Scheduling an entry from the Transactions page. */

type Row = Record<string, unknown>;

const mocks = vi.hoisted(() => ({
  transactions: [] as Record<string, unknown>[],
  schedules: [] as Record<string, unknown>[],
  accounts: [
    { name: "Checking", currency: "EUR" },
    { name: "Dollars", currency: "USD" },
  ],
  dataProvider: { getAIProviders: async () => [] },
  add: vi.fn(),
  update: vi.fn(),
  schedule: (() => {}) as (rows: unknown[], clear: () => void) => void,
  dialog: {} as {
    transaction: Record<string, unknown> | null;
    savedReceived?: number;
    onSubmit: (values: unknown) => Promise<void>;
  },
}));

vi.mock("@/components/attachments/BatchScanDialog", () => ({
  BatchScanDialog: () => null,
}));
vi.mock("@/components/attachments/useDropAttachment", () => ({
  useDropAttachment: () => ({ dropFile: () => {}, confirmDialog: null }),
}));
vi.mock("@/components/ui/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
  toast: vi.fn(),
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
      scheduledTransactions: mocks.schedules,
      accounts: mocks.accounts,
      vendors: empty,
      categories: empty,
      subCategories: empty,
      addScheduledTransaction: mocks.add,
      updateScheduledTransaction: mocks.update,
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
  default: (props: { onScheduleTransactions: typeof mocks.schedule }) => {
    mocks.schedule = props.onScheduleTransactions;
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
  () => ({
    AddEditScheduledTransactionDialog: (props: typeof mocks.dialog) => {
      mocks.dialog = props;
      return null;
    },
  }),
);
vi.mock("@/components/transactions/CSVMappingDialog", () => ({
  default: () => null,
}));
vi.mock("@/components/help/FeatureHint", () => ({ FeatureHint: () => null }));

const leg = (id: string, account: string, amount: number, over: Row = {}) => ({
  id,
  user_id: "l1",
  date: "2026-11-20T12:00:00",
  account,
  // What the bank wrote: Detect transfers links rows without renaming them.
  vendor: `SEPA ${id}`,
  category: "Transfer",
  amount,
  currency: account === "Dollars" ? "USD" : "EUR",
  transfer_id: "t1",
  ...over,
});

const openFor = async (row: Row) => {
  render(
    <MemoryRouter>
      <Transactions />
    </MemoryRouter>,
  );
  act(() => mocks.schedule([row], () => {}));
  await waitFor(() => expect(mocks.dialog.transaction).toBeTruthy());
};

const formValues = {
  date: "2030-01-15",
  account: "Checking",
  vendor: "Dollars",
  category: "Transfer",
  amount: -100,
  frequency: "3m",
  frequency_value: 3,
  frequency_unit: "m",
  recurrence_end_date: "2031-01-15",
  currency: "EUR",
  single_sided: false,
  receivingAmount: 108,
};

describe("Schedule on the Transactions page", () => {
  beforeEach(() => {
    mocks.add.mockReset();
    mocks.update.mockReset();
    mocks.schedules = [];
    mocks.transactions = [
      leg("out", "Checking", -100),
      leg("in", "Dollars", 108),
    ];
  });

  it.each([
    [0, "Dollars", 108],
    [1, "Checking", -100],
  ])(
    "opens a detected transfer with its other account (side %i)",
    async (side, vendor, received) => {
      await openFor(mocks.transactions[side]);
      expect(mocks.dialog.transaction).toMatchObject({ id: "", vendor });
      expect(mocks.dialog.savedReceived).toBe(received);
    },
  );

  it("keeps the payee of an ordinary payment", async () => {
    mocks.transactions = [
      leg("rent", "Checking", -100, { transfer_id: null, vendor: "Landlord" }),
    ];
    await openFor(mocks.transactions[0]);
    expect(mocks.dialog.transaction).toMatchObject({ vendor: "Landlord" });
    expect(mocks.dialog.savedReceived).toBeUndefined();
  });

  it("saves through the step that makes both sides, with its end date", async () => {
    await openFor(mocks.transactions[0]);
    await act(() => mocks.dialog.onSubmit(formValues));
    expect(mocks.add).toHaveBeenCalledTimes(1);
    const saved = mocks.add.mock.calls[0][0];
    expect(saved).toMatchObject({
      vendor: "Dollars",
      date: "2030-01-15T12:00:00",
      frequency: "3m",
      end_date: "2031-01-15",
      receivingAmount: 108,
      user_id: "l1",
    });
    expect(saved).not.toHaveProperty("frequency_value");
    expect(saved).not.toHaveProperty("recurrence_end_date");
  });

  it("updates both sides of a transfer already on a schedule", async () => {
    const saved = (
      id: string,
      account: string,
      vendor: string,
      amount: number,
    ) =>
      leg(id, account, amount, { vendor, transfer_id: "s", frequency: "1m" });
    mocks.schedules = [
      saved("s1", "Checking", "Dollars", -100),
      saved("s2", "Dollars", "Checking", 108),
    ];
    await openFor({ ...mocks.transactions[0], recurrence_id: "s1" });
    expect(mocks.dialog.savedReceived).toBe(108);
    await act(() => mocks.dialog.onSubmit(formValues));
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "s1",
        transfer_id: "s",
        frequency: "3m",
        end_date: "2031-01-15",
      }),
    );
    expect(mocks.add).not.toHaveBeenCalled();
  });
});
