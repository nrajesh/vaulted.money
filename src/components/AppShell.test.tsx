import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AppShell from "./AppShell";
import {
  isLedgerFreePath,
  isSettingsTabPath,
} from "@/constants/ledgerFreeRoutes";
import { AppSettingsTabs } from "@/components/navigation/AppSettingsTabs";
import { findNavItem } from "@/components/navigation/navConfig";

// Read from the menu config, so a label change cannot silently break these.
const aiLabel = findNavItem("aiAssistant")!.defaultLabel;

const ledger = vi.hoisted(() => ({
  active: null as { id: string } | null,
  isLoading: false,
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({
    activeLedger: ledger.active,
    isLoading: ledger.isLoading,
  }),
}));
vi.mock("@/components/Layout", () => ({
  default: () => <div>full layout</div>,
}));
vi.mock("@/components/theme-provider", () => ({
  useTheme: () => ({ setTheme: vi.fn(), resolvedTheme: "light" }),
}));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<AppShell />}>
          <Route path="settings" element={<div>settings page</div>} />
          <Route path="backup" element={<div>backup page</div>} />
          <Route path="transactions" element={<div>transactions</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

describe("AppShell", () => {
  it("opens app-wide settings with no ledger open, with a way back", () => {
    ledger.active = null;
    ledger.isLoading = false;
    renderAt("/settings");
    expect(screen.getByText("settings page")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to ledgers" }),
    ).toHaveAttribute("href", "/ledgers");
    expect(screen.getByRole("link", { name: aiLabel })).toHaveAttribute(
      "href",
      "/ai-providers",
    );
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("opens each ledger-free page at the top of the window", async () => {
    ledger.active = null;
    ledger.isLoading = false;
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    renderAt("/settings");
    scrollTo.mockClear();
    await userEvent.click(screen.getByRole("link", { name: "Backup" }));
    expect(screen.getByText("backup page")).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockRestore();
  });

  it("leaves ledger pages to the full layout, which sends them to the ledger list", () => {
    ledger.active = null;
    renderAt("/transactions");
    expect(screen.getByText("full layout")).toBeInTheDocument();
  });

  it("uses the full layout whenever a ledger is open", () => {
    ledger.active = { id: "l1" };
    renderAt("/settings");
    expect(screen.getByText("full layout")).toBeInTheDocument();
  });

  it("waits for the ledger to load before deciding", () => {
    ledger.active = null;
    ledger.isLoading = true;
    renderAt("/settings");
    expect(screen.getByText("full layout")).toBeInTheDocument();
  });

  it("offers the same settings tabs with a ledger open, taken from navConfig", () => {
    render(
      <MemoryRouter initialEntries={["/ai-providers"]}>
        <AppSettingsTabs />
      </MemoryRouter>,
    );
    const nav = screen.getByRole("navigation", { name: "App settings" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((a) => a.getAttribute("href")),
    ).toEqual([
      "/settings",
      "/ai-providers",
      "/language",
      "/currencies",
      "/backup",
    ]);
    expect(screen.getByRole("link", { name: aiLabel })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Backup" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("marks the AI tab on the old connect-agent address too", () => {
    render(
      <MemoryRouter initialEntries={["/connect-agent"]}>
        <AppSettingsTabs />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: aiLabel })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows the bar only on the five tab pages", () => {
    for (const path of ["/settings", "/connect-agent", "/backup"]) {
      expect(isSettingsTabPath(path)).toBe(true);
    }
    for (const path of ["/donate", "/acknowledgments", "/dashboard"]) {
      expect(isSettingsTabPath(path)).toBe(false);
    }
  });

  it("knows which pages need no ledger", () => {
    for (const path of [
      "/settings",
      "/ai-providers",
      "/connect-agent",
      "/language",
      "/currencies",
      "/backup",
      "/acknowledgments",
    ]) {
      expect(isLedgerFreePath(path)).toBe(true);
    }
    for (const path of ["/transactions", "/dashboard", "/data-management"]) {
      expect(isLedgerFreePath(path)).toBe(false);
    }
  });
});
