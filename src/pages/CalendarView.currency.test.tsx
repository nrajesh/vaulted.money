import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import CalendarView from "./CalendarView";

/*
 * A day with money in two currencies must announce (and colour) the net in the
 * selected currency, not the sum of raw amounts.
 */
const today = new Date();
const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    scheduledTransactions: [],
    transactions: [
      { id: "a", date: `${key}T00:00:00.000Z`, amount: 100, currency: "USD" },
      { id: "b", date: `${key}T00:00:00.000Z`, amount: 100, currency: "EUR" },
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
    // 1 EUR is 2 USD in this test.
    convertBetweenCurrencies: (amount: number, from: string, to: string) =>
      from === "EUR" && to === "USD" ? amount * 2 : amount,
    formatCurrency: (amount: number) => `$${amount}`,
  }),
}));
vi.mock("@/components/dashboard/calendar/DailyTransactions", () => ({
  DailyTransactions: () => null,
}));

describe("CalendarView day totals", () => {
  it("converts each amount to the selected currency before adding them up", () => {
    render(
      <TooltipProvider>
        <CalendarView />
      </TooltipProvider>,
    );
    // 100 USD + 100 EUR (= 200 USD) is 300, not the raw 200.
    expect(
      screen.getByRole("button", { name: /2 transactions, net \$300/ }),
    ).toBeInTheDocument();
  });
});
