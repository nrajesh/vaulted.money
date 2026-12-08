import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { Ledger } from "@/types/dataProvider";
import LedgerEntryPage from "@/pages/LedgerEntryPage";

/*
 * Space audit F9. The ledger list is the first screen of every visit. With
 * ledgers to pick from, the name is a one-row heading (not the big stacked
 * logo), "Manage" sits in the search row, and the list runs three across from
 * 1280px. A first visit (no ledgers) keeps the big welcome. Layout classes are
 * what jsdom can see; the real measurements are in
 * scripts/check-settings-space.mjs.
 */

const state = vi.hoisted(() => ({ ledgers: [] as unknown[] }));

vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({
    ledgers: state.ledgers,
    isLoading: false,
    switchLedger: vi.fn(),
    refreshLedgers: vi.fn(),
    deleteLedger: vi.fn(),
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
vi.mock("@/components/dialogs/ManageLedgerDialog", () => ({
  ManageLedgerDialog: () => null,
}));
vi.mock("@/components/help/FeatureHint", () => ({ FeatureHint: () => null }));
vi.mock("@/components/language/LanguageSwitcher", () => ({
  LanguageSwitcher: () => null,
}));
vi.mock("@/components/feedback/FeedbackLauncher", () => ({
  FeedbackLauncher: () => null,
}));
vi.mock("@/components/SiteFooter", () => ({ default: () => null }));
// Shows which size of lockup the page asked for.
vi.mock("@/components/BrandLockup", () => ({
  default: ({ size }: { size?: string }) => (
    <div data-testid="lockup" data-size={size} />
  ),
}));
vi.mock("@/components/dialogs/GlobalProgressDialog", () => ({
  GlobalProgressDialog: () => null,
}));
vi.mock("@/components/transactions/CSVMappingDialog", () => ({
  default: () => null,
}));
vi.mock("@/components/backup/RestoreAfterReset", () => ({
  default: () => null,
}));
vi.mock("@/components/dialogs/EraseAllDataDialog", () => ({
  default: () => null,
}));

const ledger = (id: string, name: string): Ledger => ({
  id,
  name,
  currency: "EUR",
  icon: "home",
  created_at: "2026-01-01T12:00:00.000Z",
  last_accessed: "2026-11-20T12:00:00.000Z",
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <LedgerEntryPage />
    </MemoryRouter>,
  );

describe("Ledger list space (F9)", () => {
  beforeEach(() => {
    localStorage.clear();
    state.ledgers = [ledger("a", "Home budget"), ledger("b", "Studio")];
  });

  it("shrinks the heading to one row once there are ledgers", () => {
    renderPage();
    expect(screen.getByTestId("lockup")).toHaveAttribute("data-size", "mobile");
  });

  it("keeps the big welcome on a first visit with no ledgers", () => {
    state.ledgers = [];
    renderPage();
    expect(screen.getByTestId("lockup")).toHaveAttribute("data-size", "hero");
  });

  it("puts Manage in the search row, not on a row of its own", () => {
    renderPage();
    const search = screen.getByPlaceholderText("Search ledgers...");
    const manage = screen.getByRole("button", { name: "Manage" });
    // The search box and the button share one flex row.
    const row = manage.parentElement as HTMLElement;
    expect(row).toContainElement(search);
    expect(row.className).toContain("flex");
    // And it is still a tap target of 44px.
    expect(manage.className).toContain("min-h-11");
  });

  it("lists ledgers three across from 1280px and widens the column to fit", () => {
    renderPage();
    const list = screen.getByText("Home budget").closest("[class*='grid']");
    expect(list?.className).toContain("md:grid-cols-2");
    expect(list?.className).toContain("xl:grid-cols-3");
    const column = list?.parentElement as HTMLElement;
    expect(column.className).toContain("xl:max-w-5xl");
  });

  it("keeps the narrow column while there are no ledgers", () => {
    state.ledgers = [];
    renderPage();
    expect(document.querySelector(".xl\\:max-w-5xl")).toBeNull();
  });

  it("keeps the delete-selected controls under the row only while managing", () => {
    renderPage();
    expect(screen.queryByText("Delete selected")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Manage" }));
    expect(screen.getByText("Delete selected")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Done managing" }),
    ).toBeInTheDocument();
  });
});
