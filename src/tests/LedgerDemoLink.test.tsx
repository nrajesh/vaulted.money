import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import LedgerEntryPage from "@/pages/LedgerEntryPage";
import type { Ledger } from "@/types/dataProvider";

/* "Try it with demo data" on the website links to /ledgers?demo=1. */

let ledgers: Ledger[] = [];
const generateDiverseDemoData = vi.fn(async () => undefined);

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({ getLedgers: async () => ledgers }),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({
    ledgers,
    isLoading: false,
    switchLedger: vi.fn(),
    refreshLedgers: vi.fn(),
    deleteLedger: vi.fn(),
  }),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    generateDiverseDemoData,
    setOperationProgress: vi.fn(),
    invalidateAllData: vi.fn(),
  }),
}));
vi.mock("@/contexts/HelpDrawerContext", () => ({
  useHelpDrawer: () => ({ openHelp: vi.fn() }),
}));
vi.mock("@/components/theme-provider", () => ({
  useTheme: () => ({ setTheme: vi.fn(), resolvedTheme: "light" }),
}));
vi.mock("@/hooks/useSafetyBackupWarning", () => ({
  useSafetyBackupWarning: () => vi.fn(),
}));
vi.mock("@/components/help/FeatureHint", () => ({ FeatureHint: () => null }));
vi.mock("@/components/language/LanguageSwitcher", () => ({
  LanguageSwitcher: () => null,
}));
vi.mock("@/components/feedback/FeedbackLauncher", () => ({
  FeedbackLauncher: () => null,
}));
vi.mock("@/components/backup/RestoreAfterReset", () => ({
  default: () => null,
  RestoreAfterReset: () => null,
}));
vi.mock("@/components/SiteFooter", () => ({ default: () => null }));
vi.mock("@/components/BrandLockup", () => ({ default: () => null }));
// The real dialog is replaced by a marker, so the test sees only whether it opened.
vi.mock("@/components/dialogs/EraseAllDataDialog", () => ({
  default: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <p>erase warning</p> : null,
}));

const ledger = (id: string): Ledger => ({
  id,
  name: id,
  currency: "EUR",
  created_at: "2026-01-01",
  last_accessed: "2026-01-01",
});

const renderDemoLink = () =>
  render(
    <MemoryRouter initialEntries={["/ledgers?demo=1"]}>
      <LedgerEntryPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.stubGlobal("__APP_VERSION__", "test");
  generateDiverseDemoData.mockClear();
  ledgers = [];
});

describe("the demo link on the ledgers screen", () => {
  it("loads the demo straight away when there are no ledgers, without a warning", async () => {
    renderDemoLink();
    await waitFor(() =>
      expect(generateDiverseDemoData).toHaveBeenCalledTimes(1),
    );
    expect(screen.queryByText("erase warning")).not.toBeInTheDocument();
  });

  it("still asks first when ledgers exist, and loads nothing yet", async () => {
    ledgers = [ledger("home")];
    renderDemoLink();
    expect(await screen.findByText("erase warning")).toBeInTheDocument();
    expect(generateDiverseDemoData).not.toHaveBeenCalled();
  });
});
