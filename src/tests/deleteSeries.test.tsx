import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { ScheduledTransaction } from "@/types/dataProvider";
import ScheduledTransactionsPage from "@/pages/ScheduledTransactions";
import { dueDate, nextOccurrence, isOccurrence } from "@/utils/forecasting";
import { DeleteSeriesDialog } from "@/components/dialogs/DeleteSeriesDialog";

const schedule = (extra: Partial<ScheduledTransaction> = {}) =>
  ({
    id: "rent",
    user_id: "ledger-1",
    account: "Everyday Account",
    vendor: "Hillside Lettings",
    category: "Housing",
    amount: -900,
    currency: "EUR",
    date: "2030-01-31T12:00:00",
    frequency: "Monthly",
    created_at: "2026-01-01T12:00:00",
    ...extra,
  }) as ScheduledTransaction;

const calls = vi.hoisted(() => ({
  schedules: [] as unknown[],
  deleteScheduledTransaction: vi.fn(),
  deleteMultipleTransactions: vi.fn(),
}));

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    scheduledTransactions: calls.schedules,
    deleteScheduledTransaction: calls.deleteScheduledTransaction,
    deleteMultipleTransactions: calls.deleteMultipleTransactions,
    deleteMultipleScheduledTransactions: vi.fn(),
    accounts: [],
    vendors: [],
    categories: [],
    allSubCategories: [],
    accountCurrencyMap: new Map(),
  }),
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({ formatCurrency: (amount: number) => `€${amount}` }),
}));
vi.mock("@/components/scheduled-transactions/ScheduledSearchFilterBar", () => ({
  ScheduledSearchFilterBar: () => null,
}));
vi.mock(
  "@/components/scheduled-transactions/AddEditScheduledTransactionDialog",
  () => ({ AddEditScheduledTransactionDialog: () => null }),
);
vi.mock("@/components/scheduled-transactions/SmartScheduleDialog", () => ({
  SmartScheduleDialog: () => null,
}));
vi.mock(
  "@/components/scheduled-transactions/ScheduledTransactionsTable",
  () => ({
    ScheduledTransactionsTable: ({
      onDelete,
    }: {
      onDelete: (id: string) => void;
    }) => <button onClick={() => onDelete("rent")}>Delete row</button>,
  }),
);
vi.mock("@/hooks/transactions/useLocalTransactionFilters", () => ({
  useLocalTransactionFilters: () => ({
    selectedAccounts: [],
    selectedCategories: [],
    selectedSubCategories: [],
    selectedVendors: [],
  }),
}));

describe("the dates of a schedule", () => {
  const now = new Date(2030, 0, 10, 12);

  it("finds the next one that is not skipped", () => {
    expect(nextOccurrence(schedule(), now)).toBe("2030-01-31");
    expect(
      nextOccurrence(schedule({ ignored_dates: ["2030-01-31"] }), now),
    ).toBe("2030-02-28");
  });

  it("carries an old schedule on to today or later", () => {
    const old = schedule({ date: "2029-06-05T12:00:00" });
    expect(nextOccurrence(old, now)).toBe("2030-02-05");
  });

  it("knows when none is left", () => {
    expect(
      nextOccurrence(schedule({ end_date: "2030-01-15T12:00:00" }), now),
    ).toBeNull();
    const once = schedule({ frequency: "One-time" });
    expect(nextOccurrence(once, now)).toBe("2030-01-31");
    expect(nextOccurrence(once, new Date(2030, 1, 1))).toBeNull();
  });

  it("looks far enough ahead for a rare one", () => {
    const rare = schedule({ frequency: "7y", ignored_dates: ["2030-01-31"] });
    expect(nextOccurrence(rare, now)).toBe("2037-01-31");
  });

  it("shows the date after a skipped one", () => {
    expect(dueDate(schedule())).toBe("2030-01-31T12:00:00");
    const skipped = { ignored_dates: ["2030-01-31"] };
    expect(dueDate(schedule(skipped))).toBe("2030-02-28");
    // A later skip leaves the next date alone.
    expect(dueDate(schedule({ ignored_dates: ["2030-02-28"] }))).toBe(
      "2030-01-31T12:00:00",
    );
    const last = { ...skipped, end_date: "2030-02-01T12:00:00" };
    expect(dueDate(schedule(last))).toBeNull();
  });

  it("tells its own days from others", () => {
    expect(isOccurrence(schedule(), "2030-02-28")).toBe(true);
    expect(isOccurrence(schedule(), "2030-02-27")).toBe(false);
  });
});

describe("deleting on the Scheduled transactions screen", () => {
  const remove = async () => {
    render(
      <MemoryRouter>
        <ScheduledTransactionsPage />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByText("Delete row"));
  };

  beforeEach(() => {
    vi.clearAllMocks();
    calls.schedules = [schedule()];
  });

  it("skips only the next date", async () => {
    await remove();
    expect(calls.deleteScheduledTransaction).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Skip date" }));
    expect(calls.deleteMultipleTransactions).toHaveBeenCalledWith([
      expect.objectContaining({
        is_projected: true,
        recurrence_id: "rent",
        date: "2030-01-31",
      }),
    ]);
    expect(calls.deleteScheduledTransaction).not.toHaveBeenCalled();
  });

  it("deletes the series", async () => {
    await remove();
    await userEvent.click(
      screen.getByRole("button", { name: "Delete series" }),
    );
    expect(calls.deleteScheduledTransaction).toHaveBeenCalledWith("rent");
    expect(calls.deleteMultipleTransactions).not.toHaveBeenCalled();
  });

  it("does nothing on Cancel", async () => {
    await remove();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(calls.deleteScheduledTransaction).not.toHaveBeenCalled();
    expect(calls.deleteMultipleTransactions).not.toHaveBeenCalled();
  });

  it("does not ask when there is no date to skip", async () => {
    calls.schedules = [schedule({ frequency: "One-time" })];
    await remove();
    expect(calls.deleteScheduledTransaction).toHaveBeenCalledWith("rent");
  });
});

describe("the wording", () => {
  it("offers a skip only for dates still to come", () => {
    const props = { isOpen: true, onClose: vi.fn(), onOnlyThis: vi.fn() };
    const { rerender } = render(
      <DeleteSeriesDialog {...props} upcoming={false} onSeries={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Only this one" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Skip date" })).toBeNull();
    rerender(
      <DeleteSeriesDialog {...props} upcoming count={3} onSeries={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Only these" })).toBeVisible();
  });
});
