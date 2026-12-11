import { describe, it, expect } from "vitest";
import { render as rtlRender, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import HomeStoreLinks from "@/components/homepage/HomeStoreLinks";

// The free web link is a router link, so render inside a router.
const render = (ui: ReactElement) =>
  rtlRender(<MemoryRouter>{ui}</MemoryRouter>);

describe("HomeStoreLinks", () => {
  it("renders a card for each place the app is sold", () => {
    render(<HomeStoreLinks />);
    expect(screen.getByText(/apple app store/i)).toBeInTheDocument();
    expect(screen.getByText(/google play store/i)).toBeInTheDocument();
    expect(screen.getByText("Desktop app")).toBeInTheDocument();
    // The payment firm is named only as who handles checkout, never as the title.
    expect(screen.queryByText(/^polar$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/lemon squeezy/i)).not.toBeInTheDocument();
  });

  it("links all three live stores", () => {
    render(<HomeStoreLinks />);
    expect(
      screen.getAllByRole("link", {
        name: /desktop app|apple app store|google play store/i,
      }),
    ).toHaveLength(3);
  });

  it("links only the live desktop listing, with its price", () => {
    render(<HomeStoreLinks />);
    const links = screen.getAllByRole("link", { name: /desktop app/i });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute(
      "href",
      expect.stringContaining("buy.polar.sh"),
    );
    expect(links[0]).toHaveTextContent("€9.99");
    expect(
      screen.getByRole("link", { name: /apple app store/i }),
    ).toHaveAttribute(
      "href",
      "https://apps.apple.com/app/vaulted-money/id6837669703",
    );
    expect(
      screen.getByRole("link", { name: /google play store/i }),
    ).toHaveAttribute(
      "href",
      "https://play.google.com/store/apps/details?id=com.vaultedmoney.android",
    );
  });

  it("puts mobile store cards before the desktop purchase card", () => {
    render(<HomeStoreLinks />);
    const [first, second, third] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("Apple App Store");
    expect(second).toHaveTextContent("Google Play Store");
    expect(third).toHaveTextContent("Desktop app");
  });

  it("offers current free routes without a retired TestFlight link", () => {
    render(<HomeStoreLinks />);
    expect(
      screen.getByRole("heading", { name: "Buy Vaulted Money" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Or get it free" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /web app.*open in your browser/i }),
    ).toHaveAttribute("href", "/ledgers");
    expect(
      screen.getByRole("link", {
        name: /windows devices.*microsoft store/i,
      }),
    ).toHaveAttribute("href", "https://apps.microsoft.com/detail/9PHL3WTBL6C4");
    expect(
      screen.getByRole("link", { name: /android devices.*google play/i }),
    ).toHaveAttribute(
      "href",
      "https://play.google.com/store/apps/details?id=com.vaultedmoney.android",
    );
    expect(screen.queryByRole("link", { name: /testflight/i })).toBeNull();
    expect(
      screen.getByRole("link", { name: /apple app store/i }),
    ).toHaveAttribute(
      "href",
      "https://apps.apple.com/app/vaulted-money/id6837669703",
    );
  });
});
