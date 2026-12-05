import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SettingsGroup, SettingsLinkRow, SettingsRow } from "./SettingsList";

describe("SettingsList", () => {
  it("names a control by its row title and links the help text to it", () => {
    render(
      <MemoryRouter>
        <SettingsGroup title="Group">
          <SettingsRow
            title="Lock the app"
            description="Asks every time."
            htmlFor="lock"
            control={({ descriptionId }) => (
              <input
                id="lock"
                type="checkbox"
                aria-describedby={descriptionId}
              />
            )}
          />
          <SettingsLinkRow to="/donate">Support</SettingsLinkRow>
        </SettingsGroup>
      </MemoryRouter>,
    );
    const control = screen.getByLabelText("Lock the app");
    expect(control).toHaveAccessibleDescription("Asks every time.");
    expect(screen.getByRole("link", { name: "Support" })).toHaveAttribute(
      "href",
      "/donate",
    );
  });

  it("lets a long title and control wrap instead of cutting them off", () => {
    render(
      <SettingsRow
        title="A very long setting name that has to wrap on a phone"
        control={<button type="button">Create New Ledger</button>}
      />,
    );
    const title = screen.getByText(/A very long setting name/);
    expect(title.className).toContain("break-words");
    expect(title.closest("div[class*='flex-wrap']")).not.toBeNull();
  });
});
