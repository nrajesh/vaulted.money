import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import PrivacyPolicyPage from "./PrivacyPolicyPage";

const renderPage = () =>
  render(
    <ThemeProvider>
      <MemoryRouter>
        <PrivacyPolicyPage />
      </MemoryRouter>
    </ThemeProvider>,
  );

/**
 * App Review 5.1.1(i) and 5.1.2(i): the policy must say what data goes to a
 * third-party AI, who gets it, that permission comes first, and how the
 * provider protects it. These tests keep that from being edited away.
 */
describe("Privacy policy: third-party AI services", () => {
  it("lists what is sent and to whom", () => {
    renderPage();
    const section = screen.getByRole("region", {
      name: "Third-party AI services",
    });
    const table = within(section).getByRole("table");
    expect(within(table).getByText(/Payee names/)).toBeInTheDocument();
    expect(
      within(table).getByText(/names of your categories and sub-categories/),
    ).toBeInTheDocument();
    expect(within(table).getAllByText(/API key/).length).toBeGreaterThan(0);
    expect(
      within(section).getByText(/amounts, dates, balances, account names/),
    ).toBeInTheDocument();
  });

  it("names every provider the app can send to, with its address and policy", () => {
    renderPage();
    const section = screen.getByRole("region", {
      name: "Third-party AI services",
    });
    for (const address of [
      "api.openai.com",
      "generativelanguage.googleapis.com",
      "api.anthropic.com",
      "api.mistral.ai",
      "api.perplexity.ai",
    ]) {
      expect(within(section).getByText(address)).toBeInTheDocument();
    }
    expect(
      within(section).getAllByRole("link", { name: "privacy policy" }),
    ).toHaveLength(5);
    expect(within(section).getByText(/A custom address/)).toBeInTheDocument();
  });

  it("says permission is asked first and can be withdrawn", () => {
    renderPage();
    const section = screen.getByRole("region", {
      name: "Third-party AI services",
    });
    expect(
      within(section).getByText(
        /Before anything is sent, a screen names the provider/,
      ),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/Withdraw permission/),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(
        /is not responsible for, how a provider stores/,
      ),
    ).toBeInTheDocument();
  });

  it("does not require a key for every provider, and qualifies custom addresses", () => {
    renderPage();
    const section = screen.getByRole("region", {
      name: "Third-party AI services",
    });
    expect(
      within(section).getByText(/Hosted providers need your own API key/),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/for a custom address, ask whoever runs it/),
    ).toBeInTheDocument();
  });

  it("says how data is protected, without promising what providers do", () => {
    renderPage();
    const section = screen.getByRole("region", {
      name: "Third-party AI services",
    });
    expect(
      within(section).getByRole("heading", {
        name: "How your data is protected",
      }),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/No Vaulted Money\s+server is in between/),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(
        /We expect each provider to give this data the same or equal protection/,
      ),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(/We cannot verify or control this/),
    ).toBeInTheDocument();
  });

  it("says what the app collects and how", () => {
    renderPage();
    expect(
      screen.getByRole("heading", {
        name: "What Vaulted Money collects, and how",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/The developer of Vaulted Money collects nothing/),
    ).toBeInTheDocument();
  });
});
