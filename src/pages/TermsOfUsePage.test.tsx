import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import TermsOfUsePage from "./TermsOfUsePage";

const renderPage = () =>
  render(
    <ThemeProvider>
      <MemoryRouter>
        <TermsOfUsePage />
      </MemoryRouter>
    </ThemeProvider>,
  );

describe("Terms of use page", () => {
  it("has a title and says the app is provided as it is", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: /Using Vaulted Money/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The app is provided as it is."),
    ).toBeInTheDocument();
  });

  it("puts backups and access to devices and passphrases on the user", () => {
    renderPage();
    expect(
      screen.getByText(/Making backups is your responsibility/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/You are responsible for access to your own devices/),
    ).toBeInTheDocument();
  });

  it("limits liability only as far as the law allows and keeps consumer rights", () => {
    renderPage();
    const section = screen
      .getByRole("heading", { name: "Limits of our responsibility" })
      .closest("article") as HTMLElement;
    expect(
      within(section).getByText(
        /As far as the law allows, Imaginest is not liable/,
      ),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/lost access to a device/),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/financial or physical harm/),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/intent or gross negligence/),
    ).toBeInTheDocument();
    expect(within(section).getByText(/mandatory law/)).toBeInTheDocument();
  });

  it("says it is not financial, tax or legal advice", () => {
    renderPage();
    expect(
      screen.getByText(
        /does not give financial, tax, investment or legal advice/,
      ),
    ).toBeInTheDocument();
  });

  it("carries the footer with a link to the privacy policy and these terms", () => {
    renderPage();
    expect(
      screen.getAllByRole("link", { name: "Terms of use" })[0],
    ).toHaveAttribute("href", "/terms");
    expect(
      screen.getAllByRole("link", { name: "Privacy policy" })[0],
    ).toHaveAttribute("href", "/privacy");
  });
});
