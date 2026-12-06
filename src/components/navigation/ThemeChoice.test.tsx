import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { ThemeChoice } from "./ThemeChoice";

/*
 * The phone's tab-bar "More" sheet carries the theme choice, so a phone user
 * is never left without one (re-audit N8).
 */
describe("ThemeChoice", () => {
  it("offers Light, Auto and Dark and says which is on", () => {
    render(<ThemeChoice theme="dark" setTheme={vi.fn()} />);
    const group = screen.getByRole("group", { name: "Theme" });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Auto" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("treats no saved choice as Auto", () => {
    render(<ThemeChoice setTheme={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Auto" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("changes the theme from the keyboard", async () => {
    const user = userEvent.setup();
    const setTheme = vi.fn();
    render(<ThemeChoice theme="system" setTheme={setTheme} />);
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Light" }),
    );
    await user.keyboard("{Enter}");
    expect(setTheme).toHaveBeenCalledWith("light");
  });
});
