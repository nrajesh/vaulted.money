import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CalendarGrid } from "./CalendarGrid";

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    formatCurrency: (amount: number) => `€${amount}`,
  }),
}));

/*
 * Calendar days used to be clickable divs: no tab stop, no name. Each is now a
 * button that says its date, count and net amount, and the colours have a key.
 */
const renderGrid = (onSelectDate = vi.fn()) => {
  render(
    <TooltipProvider>
      <CalendarGrid
        currentDate={new Date(2026, 11, 15, 12)}
        onDateChange={vi.fn()}
        selectedDate={new Date(2026, 11, 3, 12)}
        onSelectDate={onSelectDate}
        dayData={{
          "2026-12-02": { count: 2, netAmount: -30, hasScheduled: false },
          "2026-12-03": { count: 1, netAmount: 100, hasScheduled: true },
        }}
      />
    </TooltipProvider>,
  );
  return onSelectDate;
};

describe("CalendarGrid days", () => {
  it("names each day with its date, count and net amount", () => {
    renderGrid();
    expect(
      screen.getByRole("button", {
        name: "Wednesday, December 2, 2026: 2 transactions, net €-30",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Thursday, December 3, 2026: 1 transaction, net €100\. Has a scheduled transaction\./,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", {
        name: "Friday, December 4, 2026: no transactions",
      }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  // "3 txns" spilled out of narrow days on iPad and was English in every
  // language; the badge is now the bare number, as on phones.
  it("shows only the number on a day, with no word after it", () => {
    renderGrid();
    const counts = screen
      .getAllByTestId("calendar-day-count")
      .map((badge) => badge.textContent);
    expect(counts).toEqual(["2", "1"]);
    expect(screen.queryByText(/txns/)).not.toBeInTheDocument();
  });

  it("lets the keyboard pick a day", async () => {
    const user = userEvent.setup();
    const onSelectDate = renderGrid();
    const day = screen.getByRole("button", {
      name: "Wednesday, December 2, 2026: 2 transactions, net €-30",
    });
    day.focus();
    await user.keyboard("{Enter}");
    expect(onSelectDate).toHaveBeenCalledTimes(1);
    await user.keyboard(" ");
    expect(onSelectDate).toHaveBeenCalledTimes(2);
  });

  it("explains the colours and the dot", () => {
    renderGrid();
    const key = screen.getByRole("list", { name: "How to read the days" });
    expect(key).toHaveTextContent("Green: more came in than went out");
    expect(key).toHaveTextContent("Red: more went out than came in");
    expect(key).toHaveTextContent("Blue dot: a scheduled transaction is due");
  });
});
