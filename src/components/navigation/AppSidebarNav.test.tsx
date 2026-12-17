import { beforeAll, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebarNav } from "./AppSidebarNav";
import { findNavItem } from "@/components/navigation/navConfig";

// Read from the menu config, so a label change cannot silently break these.
const aiLabel = findNavItem("aiAssistant")!.defaultLabel;

const renderNav = (
  path: string,
  env = { isNative: false, hasDesktopBridge: false },
  defaultOpen = true,
) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <SidebarProvider defaultOpen={defaultOpen}>
        <AppSidebarNav env={env} />
      </SidebarProvider>
    </MemoryRouter>,
  );

describe("AppSidebarNav", () => {
  // SidebarProvider reads matchMedia, which jsdom does not provide.
  beforeAll(() => {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
  });

  it("shows the intent groups with plain labels", () => {
    renderNav("/dashboard");
    for (const label of [
      "Everyday",
      "Plan & understand",
      "Organise",
      "AI & connections",
      "More options",
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "Payees" })).toHaveAttribute(
      "href",
      "/vendors",
    );
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("folds power-user pages away until opened", async () => {
    renderNav("/dashboard");
    expect(screen.queryByRole("link", { name: "Change history" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "More options" }));
    expect(screen.getByRole("link", { name: "Change history" })).toBeVisible();
  });

  it("leaves the settings-bar pages out of the menu", async () => {
    renderNav("/dashboard");
    await userEvent.click(screen.getByRole("button", { name: "More options" }));
    for (const name of ["Currencies", "Language", "Backup & data"]) {
      expect(screen.queryByRole("link", { name })).toBeNull();
    }
    expect(screen.getByRole("link", { name: "Settings" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Support" })).toBeVisible();
  });

  it("unfolds More options when the current page is inside it", () => {
    renderNav("/change-history");
    expect(
      screen.getByRole("link", { name: "Change history" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("has a single AI entry, also where agents cannot connect", () => {
    renderNav("/dashboard");
    expect(screen.getByRole("link", { name: aiLabel })).toHaveAttribute(
      "href",
      "/ai-providers",
    );
    expect(
      screen.queryByRole("link", { name: "Connect other AI apps" }),
    ).toBeNull();
  });

  it("opens Reports and highlights it on a report page", () => {
    renderNav("/reports/advanced", { isNative: false, hasDesktopBridge: true });
    expect(screen.getByRole("link", { name: "Detailed" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows More options the same in the narrow sidebar, hovered or not", async () => {
    renderNav(
      "/dashboard",
      { isNative: false, hasDesktopBridge: false },
      false,
    );
    // Icons only: the group is open and has no fold button.
    expect(
      screen.getByRole("link", { name: "Change history" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "More options" })).toBeNull();
    // Pointer over the sidebar (it widens): still open, still no fold button.
    const sidebar = document.querySelector("[data-sidebar='sidebar']");
    if (sidebar) await userEvent.hover(sidebar);
    expect(
      screen.getByRole("link", { name: "Change history" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "More options" })).toBeNull();
  });
});
