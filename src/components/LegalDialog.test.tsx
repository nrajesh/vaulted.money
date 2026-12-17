import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import { LegalLink } from "./LegalDialog";

describe("LegalLink", () => {
  it("opens the terms in a dialog that closes with Escape, with no page header", async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LegalLink document="terms">Terms of use</LegalLink>
        </MemoryRouter>
      </ThemeProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Terms of use" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Vaulted Money home/i }),
    ).toBeNull();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
