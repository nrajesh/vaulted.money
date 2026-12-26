import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DateShortcuts } from "./DateShortcuts";

describe("DateShortcuts", () => {
  afterEach(() => vi.useRealTimers());

  it("uses short names that fit one row, with the full date spoken", () => {
    // A Wednesday.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 11, 12));
    render(<DateShortcuts value="2026-11-11" onPick={() => {}} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual([
      "Fri",
      "Yest",
      "Today",
      "Tom",
      "Mon",
    ]);
    expect(buttons[0]).toHaveAccessibleName("Friday, November 6");
    expect(buttons[1]).toHaveAccessibleName("Yesterday");
    expect(screen.getByRole("group")).toHaveClass("flex-nowrap");
  });
});
