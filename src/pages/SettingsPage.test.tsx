import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SettingsPage from "./SettingsPage";

const ledger = vi.hoisted(() => ({
  active: null as { id: string; name: string } | null,
  folderSyncSupported: true,
}));

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    selectedCurrency: "USD",
    setCurrency: vi.fn(),
    availableCurrencies: [{ code: "USD", name: "US Dollar" }],
  }),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({
    activeLedger: ledger.active,
    updateLedgerDetails: vi.fn(),
  }),
}));
vi.mock("@/hooks/useSyncConfig", () => ({
  useSyncConfig: () => ({
    config: { autoSyncEnabled: true, syncDirectoryHandle: null },
    folderSyncSupported: ledger.folderSyncSupported,
    toggleAutoSync: vi.fn(),
  }),
}));
vi.mock("@/components/dialogs/ManageLedgerDialog", () => ({
  ManageLedgerDialog: () => null,
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>,
  );

vi.mock("@/components/settings/SyncSecurityPanel", () => ({
  SyncSecurityPanel: () => <div>Sync passphrase panel</div>,
}));

describe("SettingsPage", () => {
  it("hides the sync location, steps and passphrase when the browser cannot sync to a folder", () => {
    ledger.active = null;
    ledger.folderSyncSupported = false;
    renderPage();
    expect(
      screen.getByText(/does not support local folder sync/),
    ).toBeInTheDocument();
    expect(screen.queryByText("Sync location")).toBeNull();
    expect(screen.queryByText("Sync passphrase panel")).toBeNull();
    expect(
      screen.queryByRole("switch", {
        name: "Automatically sync across devices",
      }),
    ).toBeNull();
    ledger.folderSyncSupported = true;
  });

  it("keeps the sync location and passphrase where folder sync works", () => {
    ledger.active = null;
    ledger.folderSyncSupported = true;
    renderPage();
    expect(screen.getByText("Sync location")).toBeInTheDocument();
    expect(screen.getByText("Sync passphrase panel")).toBeInTheDocument();
    expect(screen.queryByText(/does not support local folder sync/)).toBeNull();
  });

  it("leaves AI to the top menu instead of repeating it as a row", () => {
    ledger.active = null;
    renderPage();
    expect(screen.queryByRole("link", { name: "Open AI & agents" })).toBeNull();
    expect(screen.queryByLabelText(/API Key/i)).toBeNull();
    expect(screen.queryByText("Local API")).toBeNull();
  });

  it("carries the footer's badges and links under About, since phones and apps have no footer", () => {
    ledger.active = null;
    renderPage();
    expect(screen.getByText("Privacy-first")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Privacy policy" }),
    ).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Terms of use" })).toHaveAttribute(
      "href",
      "/terms",
    );
    expect(
      screen.getAllByRole("link", { name: "Imaginest" })[0],
    ).toHaveAttribute("href", "https://imaginest.nl");
  });

  it("opens without a ledger and still offers the app-wide settings", () => {
    ledger.active = null;
    renderPage();
    expect(
      screen.getByRole("link", { name: "Choose a ledger" }),
    ).toHaveAttribute("href", "/ledgers");
    expect(screen.queryByText("Default currency")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Every ledger on this device" }),
    ).toBeInTheDocument();
    // "Future Transactions" did nothing and was removed.
    expect(screen.queryByText("Future Transactions")).toBeNull();
    expect(screen.getByText("Cross-device continuity")).toBeInTheDocument();
  });

  it("shows the open ledger's own settings first", () => {
    ledger.active = { id: "l1", name: "Home" };
    renderPage();
    expect(
      screen.getByRole("heading", { name: "This ledger: Home" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Default currency")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Choose a ledger" })).toBeNull();
  });

  it("sits left, with the two sections side by side from 1024px (F10)", () => {
    ledger.active = { id: "l1", name: "Home" };
    renderPage();
    const first = screen
      .getByRole("heading", { name: "This ledger: Home" })
      .closest("section") as HTMLElement;
    const second = screen
      .getByRole("heading", { name: "Every ledger on this device" })
      .closest("section") as HTMLElement;
    // Both sections are in one grid that gets two columns at lg.
    expect(first.parentElement).toBe(second.parentElement);
    expect(first.parentElement?.className).toContain("lg:grid-cols-2");
    // The column no longer centres itself in a 768px strip.
    const page = first.parentElement?.parentElement as HTMLElement;
    expect(page.className).not.toContain("mx-auto");
    expect(page.className).not.toContain("max-w-3xl");
  });

  it("puts Edit and Create ledger side by side on a phone (F21)", () => {
    ledger.active = { id: "l1", name: "Home" };
    renderPage();
    const edit = screen.getByRole("button", { name: "Edit current ledger" });
    const create = screen.getByRole("button", { name: "Create new ledger" });
    expect(edit.parentElement).toBe(create.parentElement);
    expect(edit.parentElement?.className).toContain("grid-cols-2");
  });

  it("shows the app version in About so people can quote it in bug reports", () => {
    vi.stubGlobal("__APP_VERSION__", "9.8.7");
    ledger.active = null;
    renderPage();
    expect(screen.getByTestId("app-version")).toHaveTextContent("v9.8.7");
    vi.unstubAllGlobals();
  });
});
