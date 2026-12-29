import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DayField } from "./DayField";

const open = () => {
  render(
    <DayField
      label="Start date"
      value="2030-01-15"
      text="15/01/2030"
      min="2030-01-01"
      onChange={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /^Start date:/ }));
};

const month = (name: string) => screen.getByRole("grid", { name });

const swipe = (dx: number, dy: number) => {
  const area = screen.getByTestId("calendar-swipe");
  fireEvent.touchStart(area, {
    touches: [{ clientX: 200, clientY: 300 }],
  });
  fireEvent.touchEnd(area, {
    changedTouches: [{ clientX: 200 + dx, clientY: 300 + dy }],
  });
};

describe("DayField", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("changes month with a swipe, either way round", () => {
    open();
    expect(month("January 2030")).toBeInTheDocument();
    swipe(-120, 5);
    expect(month("February 2030")).toBeInTheDocument();
    swipe(0, -120);
    expect(month("March 2030")).toBeInTheDocument();
    swipe(120, 0);
    expect(month("February 2030")).toBeInTheDocument();
  });

  it("changes month with the arrows, and jumps with the year list", () => {
    open();
    const arrows = screen.getByRole("navigation");
    // Taps between the arrows reach the month and year underneath.
    expect(arrows).toHaveClass("z-10", "pointer-events-none");
    fireEvent.click(screen.getByRole("button", { name: /Next Month/ }));
    expect(month("February 2030")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: /Year/ }), {
      target: { value: "2032" },
    });
    expect(month("February 2032")).toBeInTheDocument();
  });

  it("does not swipe back past the first allowed month", () => {
    open();
    swipe(120, 0);
    expect(month("January 2030")).toBeInTheDocument();
  });

  it("opens in the middle of a phone screen, so no part is cut off", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("max-width"),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    open();
    expect(
      screen.getByRole("dialog", { name: "Start date" }),
    ).toBeInTheDocument();
  });
});
