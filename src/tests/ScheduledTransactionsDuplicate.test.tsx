import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { ScheduledTransaction } from "@/types/dataProvider";
import ScheduledTransactionsPage from "@/pages/ScheduledTransactions";

/*
 * Duplicate on the Scheduled transactions screen opens the add window with a copy of
 * the schedule, under no id until it is saved.
 */

const rent: ScheduledTransaction = {
  id: "sched-rent",
  user_id: "ledger-1",
  account: "Everyday Account",
  vendor: "Hillside Lettings",
  category: "Housing",
  sub_category: "Rent",
  amount: -900,
  currency: "EUR",
  date: "2026-12-01T12:00:00.000Z",
  frequency: "1m",
  end_date: "2027-12-01T12:00:00.000Z",
  remarks: "Flat rent",
  created_at: "2026-01-01T12:00:00.000Z",
  last_processed: "2026-11-01T12:00:00.000Z",
  ignored_dates: ["2026-08-01T12:00:00.000Z"],
};

const transfer: ScheduledTransaction = {
  id: "sched-savings",
  user_id: "ledger-1",
  account: "Everyday Account",
  vendor: "Rainy Day Savings",
  category: "Transfer",
  amount: -100,
  currency: "EUR",
  date: "2026-12-05T12:00:00.000Z",
  frequency: "1m",
  created_at: "2026-01-01T12:00:00.000Z",
  transfer_id: "transfer-1",
};

// A stand-in store: the real provider gives every added schedule a new id.
let stored: ScheduledTransaction[] = [];
const addScheduledTransaction = vi.fn(
  async (schedule: Omit<ScheduledTransaction, "id" | "created_at">) => {
    stored.push({
      ...schedule,
      id: `new-${stored.length}`,
      created_at: "2026-11-22T12:00:00.000Z",
    });
  },
);

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    scheduledTransactions: [rent, transfer],
    addScheduledTransaction,
    updateScheduledTransaction: vi.fn(),
    deleteScheduledTransaction: vi.fn(),
    deleteMultipleScheduledTransactions: vi.fn(),
    unlinkScheduledTransaction: vi.fn(),
    addTransaction: vi.fn(),
    invalidateAllData: vi.fn(),
    accounts: [],
    vendors: [],
    categories: [],
    allSubCategories: [],
    accountCurrencyMap: new Map([["Everyday Account", "EUR"]]),
  }),
}));

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    formatCurrency: (amount: number) => `€${amount}`,
  }),
}));

const toastSuccess = vi.fn();
const dialog = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccess(...args),
    error: vi.fn(),
  },
}));

vi.mock("@/utils/haptics", () => ({
  lightHaptic: vi.fn(() => Promise.resolve()),
}));

// Chrome the list does not depend on.
vi.mock("@/components/help/FeatureHint", () => ({ FeatureHint: () => null }));
vi.mock("@/components/layout/PageActionBar", () => ({
  PageActionBar: () => null,
}));
vi.mock("@/components/scheduled-transactions/ScheduledSearchFilterBar", () => ({
  ScheduledSearchFilterBar: () => null,
}));
vi.mock(
  "@/components/scheduled-transactions/AddEditScheduledTransactionDialog",
  () => ({
    AddEditScheduledTransactionDialog: (props: unknown) => {
      dialog(props);
      return null;
    },
  }),
);
vi.mock("@/components/scheduled-transactions/SmartScheduleDialog", () => ({
  SmartScheduleDialog: () => null,
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <ScheduledTransactionsPage />
    </MemoryRouter>,
  );

const phoneCard = (payee: string) =>
  screen
    .getAllByText(payee)
    .find((element) => element.closest("[data-swipe-card]"))
    ?.closest("[data-swipe-card]") as HTMLElement;

describe("Duplicating a scheduled transaction", () => {
  beforeEach(() => {
    stored = [];
    vi.clearAllMocks();
  });

  it("opens the window filled in, and adds nothing until saved", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(
      within(phoneCard("Hillside Lettings")).getByRole("button", {
        name: "More actions for Hillside Lettings",
      }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Duplicate" }),
    );

    expect(addScheduledTransaction).not.toHaveBeenCalled();
    expect(dialog.mock.lastCall?.[0]).toMatchObject({
      isOpen: true,
      transaction: {
        id: "",
        vendor: rent.vendor,
        amount: rent.amount,
        frequency: rent.frequency,
        end_date: rent.end_date,
      },
    });
  });
});
