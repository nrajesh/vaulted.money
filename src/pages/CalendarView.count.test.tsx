import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import CalendarView from "./CalendarView";

/*
 * The number on a day counts scheduled items (the blue dot) as well as
 * entered ones, so 3 entered + 1 scheduled reads 4, matching the day's list.
 */
const today = new Date();
const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
const entered = (id: string) => ({
  id,
  date: `${key}T00:00:00.000Z`,
  amount: 10,
  currency: "USD",
  category: "Food",
});

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    transactions: [entered("a"), entered("b"), entered("c")],
    scheduledTransactions: [
      {
        id: "s1",
        user_id: "u",
        account: "Cash",
        vendor: "Landlord",
        category: "Housing",
        amount: -50,
        currency: "USD",
        date: new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate(),
          12,
        ).toISOString(),
        frequency: "1y",
        created_at: "2020-01-01T00:00:00.000Z",
      },
    ],
  }),
}));
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({ getBudgetsWithSpending: async () => [] }),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "home" } }),
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    selectedCurrency: "USD",
    convertBetweenCurrencies: (amount: number) => amount,
    formatCurrency: (amount: number) => `$${amount}`,
  }),
}));
vi.mock("@/components/dashboard/calendar/DailyTransactions", () => ({
  DailyTransactions: () => null,
}));

describe("CalendarView day count", () => {
  it("counts scheduled items with entered ones", () => {
    render(
      <TooltipProvider>
        <CalendarView />
      </TooltipProvider>,
    );
    expect(
      screen.getByRole("button", {
        name: /4 transactions.*Has a scheduled transaction/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Number: transactions that day, scheduled ones included",
      ),
    ).toBeInTheDocument();
  });
});
