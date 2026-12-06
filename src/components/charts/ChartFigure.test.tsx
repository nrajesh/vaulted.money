import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ChartFigure } from "./ChartFigure";

/*
 * The picture is hidden from screen readers by role="img", so the numbers must
 * be reachable some other way: a table, read beside the chart and never shown.
 */
describe("ChartFigure", () => {
  it("names the picture and offers the same numbers as a table", () => {
    render(
      <ChartFigure
        label="Net income by month"
        table={{
          headers: ["Month", "Amount"],
          rows: [
            ["2026-10", "€100"],
            ["2026-11", "€250"],
          ],
        }}
      >
        <svg />
      </ChartFigure>,
    );
    expect(
      screen.getByRole("img", { name: "Net income by month" }),
    ).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Net income by month" });
    // The wrapper is hidden, not the table: a table ignores `sr-only`'s
    // width and clipping and would stretch the page on a phone.
    expect(table).not.toHaveClass("sr-only");
    expect(table.parentElement).toHaveClass("sr-only");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Month", "Amount"]);
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(within(table).getByText("€250")).toBeInTheDocument();
  });

  it("adds no table when there is none to give", () => {
    render(
      <ChartFigure label="Decoration">
        <svg />
      </ChartFigure>,
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
