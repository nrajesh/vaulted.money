import { afterEach, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n/config";
import { saveEnabledLanguages } from "@/i18n/languagePreferences";
import DonationPage from "@/pages/DonationPage";

const renderPage = () =>
  render(
    <I18nextProvider i18n={i18n}>
      <DonationPage />
    </I18nextProvider>,
  );

describe("Support the project page", () => {
  afterEach(async () => {
    await i18n.changeLanguage("en");
    saveEnabledLanguages(["en"]);
  });

  it("explains the project and offers optional support, without QR codes", async () => {
    await i18n.changeLanguage("en");
    renderPage();

    expect(
      screen.getByRole("heading", { name: "Why Vaulted Money exists" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No ads, no tracking and no selling your data."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByText(/revolut|paypal/i)).not.toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /sponsor on github/i }),
    ).toHaveAttribute("href", "https://github.com/sponsors/nrajesh");
  });

  it("links all three paid app stores and Polar", async () => {
    await i18n.changeLanguage("en");
    renderPage();

    const stores = within(
      screen.getByRole("region", { name: "Pay once in a store" }),
    );
    expect(stores.getByText("Apple App Store")).toBeInTheDocument();
    expect(stores.getByText("Google Play Store")).toBeInTheDocument();
    expect(stores.getByText("Microsoft Store")).toBeInTheDocument();
    expect(stores.getByText("Desktop app")).toBeInTheDocument();
    expect(stores.queryByText("Coming soon")).not.toBeInTheDocument();
    expect(screen.queryByText(/lemon squeezy/i)).not.toBeInTheDocument();
    // All three paid app-store listings and Polar are live.
    const links = stores.getAllByRole("link");
    expect(links).toHaveLength(4);
    expect(
      links.find((link) => link.textContent?.includes("Polar")),
    ).toHaveAttribute("href", expect.stringContaining("buy.polar.sh"));
    expect(
      links.find((link) => link.textContent?.includes("Apple App Store")),
    ).toHaveAttribute(
      "href",
      "https://apps.apple.com/app/vaulted-money/id6837669703",
    );
    expect(
      links.find((link) => link.textContent?.includes("Google Play Store")),
    ).toHaveAttribute(
      "href",
      "https://play.google.com/store/apps/details?id=com.vaultedmoney.android",
    );
    expect(
      links.find((link) => link.textContent?.includes("Microsoft Store")),
    ).toHaveAttribute("href", "https://apps.microsoft.com/detail/9PHL3WTBL6C4");
  });

  it("is translated", async () => {
    // A language applies only once it is the enabled one (one at a time).
    saveEnabledLanguages(["ta"]);
    await i18n.changeLanguage("ta");
    renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "திட்டத்தை ஆதரிக்கவும்" }),
    ).toBeInTheDocument();
    const stores = within(
      screen.getByRole("region", { name: "ஸ்டோரில் ஒருமுறை பணம் செலுத்துங்கள்" }),
    );
    expect(stores.queryByText("விரைவில்")).not.toBeInTheDocument();
    expect(stores.getAllByRole("link")).toHaveLength(4);
  });
});
