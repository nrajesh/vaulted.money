import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import "@/i18n/config";
import AlertsAndInsights from "./AlertsAndInsights";
import { formatDateToYYYYMMDD } from "@/lib/utils";

const ledger = vi.hoisted(() => ({
  accounts: [] as unknown[],
  transactions: [] as unknown[],
  scheduledTransactions: [] as unknown[],
  vendors: [] as unknown[],
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ledger,
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    formatCurrency: (value: number) => `€${value.toFixed(2)}`,
    convertBetweenCurrencies: (value: number) => value,
    selectedCurrency: "EUR",
  }),
}));

const account = (name: string, balance: number, over = {}) => ({
  id: name,
  name,
  is_account: true,
  type: "Checking",
  currency: "EUR",
  starting_balance: 0,
  running_balance: balance,
  ...over,
});
const food = (amount: number) => ({
  id: String(amount),
  date: `${formatDateToYYYYMMDD(new Date())}T12:00:00`,
  account: "Everyday",
  vendor: "Shop",
  category: "Food",
  sub_category: "Cafe",
  amount,
  currency: "EUR",
});

/** With what the filters leave: here, always a single large expense. */
const show = (budgets: unknown[] = []) =>
  render(
    <MemoryRouter>
      <AlertsAndInsights
        historicalTransactions={[food(-500)] as never}
        accounts={ledger.accounts as never}
        budgets={budgets as never}
      />
    </MemoryRouter>,
  );

describe("AlertsAndInsights", () => {
  beforeEach(() => {
    ledger.accounts = [account("Everyday", 2344.49)];
    ledger.transactions = [food(-9)];
    ledger.scheduledTransactions = [];
  });

  it("goes by the real balance, not by what the filters left", () => {
    show();
    expect(screen.getByText(/no financial alerts/i)).toBeInTheDocument();
  });

  it("does not warn about a loan, a closed account or a rounding remainder", () => {
    ledger.accounts = [
      account("Mortgage", -300000, { type: "Other", starting_balance: -4e5 }),
      account("Old card", -20, { closed: true }),
      account("Emptied", -0.000000001),
    ];
    show();
    expect(screen.getByText(/no financial alerts/i)).toBeInTheDocument();
  });

  it("warns about an account that is overdrawn", () => {
    ledger.accounts = [account("Everyday", -12)];
    show();
    expect(screen.getByText(/below zero/i)).toHaveTextContent("Everyday");
  });

  it("names a budget's sub-category and counts the whole month", () => {
    show([
      {
        id: "b",
        category_name: "Food",
        sub_category_name: "Cafe",
        target_amount: 10,
        currency: "EUR",
        frequency: "Monthly",
        is_active: true,
      },
    ]);
    const line = screen.getByText(/of its limit/i);
    expect(line).toHaveTextContent(/Cafe/);
    expect(line).toHaveTextContent("90%");
  });
});
