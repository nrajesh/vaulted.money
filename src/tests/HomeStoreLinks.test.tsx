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

  it("shows Coming Soon on the two phone stores only", () => {
    render(<HomeStoreLinks />);
    expect(screen.getAllByText("Coming Soon")).toHaveLength(2);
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
    // The phone stores stay plain, non-clickable cards until their listings are live.
    expect(
      screen.queryAllByRole("link", { name: /apple app store|google play/i }),
    ).toHaveLength(0);
  });

  it("puts the card you can buy before the Coming Soon cards", () => {
    render(<HomeStoreLinks />);
    const [first, second, third] = screen.getAllByRole("listitem").slice(0, 3);
    expect(first).toHaveTextContent("Desktop app");
    expect(second).toHaveTextContent("Coming Soon");
    expect(third).toHaveTextContent("Coming Soon");
  });

  it("says it is for buying and offers a free route for every platform", () => {
    render(<HomeStoreLinks />);
    expect(
      screen.getByRole("heading", { name: "Buy Vaulted Money" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Or get it free" }),
    ).toBeInTheDocument();
    const latestRelease =
      "https://github.com/nrajesh/vaulted.money/releases/latest";
    expect(
      screen.getByRole("link", { name: /web app.*open in your browser/i }),
    ).toHaveAttribute("href", "/ledgers");
    expect(
      screen.getByRole("link", {
        name: /desktop devices.*download from github/i,
      }),
    ).toHaveAttribute("href", latestRelease);
    expect(
      screen.getByRole("link", { name: /android devices.*apk from github/i }),
    ).toHaveAttribute("href", latestRelease);
    expect(
      screen.getByRole("link", { name: /iphone and ipad.*testflight/i }),
    ).toHaveAttribute("href", "https://testflight.apple.com/join/U96ZgPyY");
  });
});
