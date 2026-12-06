import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { Ledger } from "@/types/dataProvider";
import LedgerEntryPage from "@/pages/LedgerEntryPage";

/*
 * The ledger cards are opened with a keyboard: the name is a real button (the
 * card itself is a click-only <div>), so Tab reaches it and Enter or Space
 * opens the ledger exactly once.
 */

const mockSwitchLedger = vi.fn();
const mockDeleteLedger = vi.fn();

const ledgers: Ledger[] = [
  {
    id: "ledger-home",
    name: "Home budget",
    currency: "EUR",
    icon: "home",
    created_at: "2026-01-01T12:00:00.000Z",
    last_accessed: "2026-11-20T12:00:00.000Z",
  },
  {
    id: "ledger-work",
    name: "Side business",
    currency: "USD",
    icon: "building",
    created_at: "2026-01-01T12:00:00.000Z",
    last_accessed: "2026-11-21T12:00:00.000Z",
  },
];

vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({
    ledgers,
    isLoading: false,
    switchLedger: mockSwitchLedger,
    refreshLedgers: vi.fn(),
    deleteLedger: mockDeleteLedger,
  }),
}));

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    generateDiverseDemoData: vi.fn(),
    setOperationProgress: vi.fn(),
  }),
}));

vi.mock("@/contexts/HelpDrawerContext", () => ({
  useHelpDrawer: () => ({ openHelp: vi.fn() }),
}));

vi.mock("@/components/theme-provider", () => ({
  useTheme: () => ({ setTheme: vi.fn(), resolvedTheme: "light" }),
}));

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({}),
}));

vi.mock("@/hooks/useSafetyBackupWarning", () => ({
  useSafetyBackupWarning: () => vi.fn(),
}));

// The ledger dialog is stubbed so the test can see which ledger it edits.
vi.mock("@/components/dialogs/ManageLedgerDialog", () => ({
  ManageLedgerDialog: ({
    isOpen,
    ledgerToEdit,
  }: {
    isOpen: boolean;
    ledgerToEdit?: Ledger;
  }) =>
    isOpen ? (
      <div role="dialog" aria-label="Ledger dialog">
        {ledgerToEdit ? `Editing ${ledgerToEdit.name}` : "Creating"}
      </div>
    ) : null,
}));

// Heavy chrome the cards do not depend on.
vi.mock("@/components/help/FeatureHint", () => ({ FeatureHint: () => null }));
vi.mock("@/components/language/LanguageSwitcher", () => ({
  LanguageSwitcher: () => null,
}));
vi.mock("@/components/feedback/FeedbackLauncher", () => ({
  FeedbackLauncher: () => null,
}));
vi.mock("@/components/SiteFooter", () => ({ default: () => null }));
vi.mock("@/components/BrandLockup", () => ({ default: () => null }));
vi.mock("@/components/dialogs/GlobalProgressDialog", () => ({
  GlobalProgressDialog: () => null,
}));
vi.mock("@/components/transactions/CSVMappingDialog", () => ({
  default: () => null,
}));
vi.mock("@/components/dialogs/EraseAllDataDialog", () => ({
  default: () => null,
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <LedgerEntryPage />
    </MemoryRouter>,
  );

describe("Ledger cards by keyboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("Tab reaches each ledger by name, and Enter opens it once", async () => {
    const user = userEvent.setup();
    renderPage();
    const open = screen.getByRole("button", { name: "Home budget" });

    // Tab until the ledger's button has focus (nothing else opens a ledger).
    for (let presses = 0; presses < 40; presses += 1) {
      if (document.activeElement === open) break;
      await user.tab();
    }
    expect(document.activeElement).toBe(open);

    await user.keyboard("{Enter}");
    expect(mockSwitchLedger).toHaveBeenCalledTimes(1);
    expect(mockSwitchLedger).toHaveBeenCalledWith("ledger-home");
  });

  it("Space opens a ledger too", async () => {
    const user = userEvent.setup();
    renderPage();
    const open = screen.getByRole("button", { name: "Side business" });
    open.focus();
    await user.keyboard(" ");
    expect(mockSwitchLedger).toHaveBeenCalledTimes(1);
    expect(mockSwitchLedger).toHaveBeenCalledWith("ledger-work");
  });

  it("a mouse click on the card still opens the ledger once", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Home budget" }));
    expect(mockSwitchLedger).toHaveBeenCalledTimes(1);
  });
});
