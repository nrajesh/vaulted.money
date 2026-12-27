import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AnalyticsChartView } from "./AnalyticsChartView";

vi.mock("@/contexts/CurrencyContext", () => {
  const currency = {
    selectedCurrency: "USD",
    convertBetweenCurrencies: (amount: number) => amount,
  };
  return { useCurrency: () => currency };
});
vi.mock("./SpendingSummaryHeader", () => ({
  SpendingSummaryHeader: ({ periodLabel }: { periodLabel: string }) => (
    <p data-testid="period">{periodLabel}</p>
  ),
}));
vi.mock("./SpendingLineChart", () => ({ SpendingLineChart: () => null }));
vi.mock("./PeriodSelector", () => ({ PeriodSelector: () => null }));
vi.mock("./EntityBreakdownTable", () => ({ EntityBreakdownTable: () => null }));

describe("the chart and the date filter", () => {
  it("goes back to this month when the date filter is removed", () => {
    const range = { from: new Date(2020, 0, 5), to: new Date(2020, 2, 5) };
    const { rerender } = render(
      <AnalyticsChartView transactions={[]} filterDateRange={range} />,
    );
    expect(screen.getByTestId("period")).toHaveTextContent("2020");

    rerender(<AnalyticsChartView transactions={[]} />);
    expect(screen.getByTestId("period")).toHaveTextContent("This month");
  });
});
