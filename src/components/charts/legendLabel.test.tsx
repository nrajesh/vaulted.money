import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { legendLabel } from "./legendLabel";

describe("legendLabel", () => {
  it("uses the page's text colour, never the series colour", () => {
    render(<>{legendLabel("12px")("Groceries")}</>);
    const text = screen.getByText("Groceries");
    // The series colour stays on the chip beside the text.
    expect(text).toHaveClass("text-foreground");
    expect(text.style.color).toBe("");
    expect(text.style.fontSize).toBe("12px");
  });
});
