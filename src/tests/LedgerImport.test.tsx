import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import LedgerEntryPage from "@/pages/LedgerEntryPage";
import type { Ledger } from "@/types/dataProvider";

/* Importing from the ledgers screen, against the real data provider. */

const provider = new LocalDataProvider();
let ledgers: Ledger[] = [];
let csvRows: Record<string, unknown>[] = [];

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => provider,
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
    generateDiverseDemoData: vi.fn(),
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
vi.mock("@/components/dialogs/ManageLedgerDialog", () => ({
  ManageLedgerDialog: ({
    isOpen,
    onConfirm,
  }: {
    isOpen: boolean;
    onConfirm?: (values: { name: string; currency: string }) => void;
  }) =>
    isOpen && onConfirm ? (
      <button onClick={() => onConfirm({ name: "Fresh", currency: "EUR" })}>
        confirm new ledger
      </button>
    ) : null,
}));
// Stands in for the mapping window: pick a destination, then import.
vi.mock("@/components/transactions/CSVMappingDialog", () => ({
  default: ({
    isOpen,
    destination,
    onConfirm,
  }: {
    isOpen: boolean;
    destination: { onChange: (value: string) => void; value: string | null };
    onConfirm: (rows: unknown[], config: unknown) => void;
  }) =>
    isOpen ? (
      <div>
        <span>destination:{destination.value ?? "none"}</span>
        <button onClick={() => destination.onChange("home")}>pick home</button>
        <button onClick={() => destination.onChange("new")}>pick new</button>
        <button
          onClick={() =>
            onConfirm(csvRows, {
              delimiter: ",",
              dateFormat: "auto",
              decimalSeparator: ".",
              expenseSign: "negative",
              importMode: "append",
              removeUnused: false,
            })
          }
        >
          run import
        </button>
      </div>
    ) : null,
}));
vi.mock("@/components/help/FeatureHint", () => ({ FeatureHint: () => null }));
vi.mock("@/components/language/LanguageSwitcher", () => ({
  LanguageSwitcher: () => null,
}));
vi.mock("@/components/feedback/FeedbackLauncher", () => ({
  FeedbackLauncher: () => null,
}));
vi.mock("@/components/SiteFooter", () => ({ default: () => null }));
vi.mock("@/components/BrandLockup", () => ({ default: () => null }));
vi.mock("@/components/dialogs/EraseAllDataDialog", () => ({
  default: () => null,
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <LedgerEntryPage />
    </MemoryRouter>,
  );

const chooseCsv = async (user: ReturnType<typeof userEvent.setup>) => {
  const input = document.querySelector<HTMLInputElement>(
    'input[type="file"][accept=".csv"]',
  )!;
  await user.upload(input, new File(["x"], "t.csv", { type: "text/csv" }));
};

beforeEach(async () => {
  vi.stubGlobal("__APP_VERSION__", "test");
  localStorage.clear();
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
  await db.ledgers.add({
    id: "home",
    name: "Home",
    currency: "EUR",
    created_at: "2026-01-01",
    last_accessed: "2026-01-01",
  });
  ledgers = await provider.getLedgers();
  csvRows = [
    { Date: "2026-01-02", Account: "Checking", Vendor: "Shop", Amount: "-1" },
  ];
});
afterEach(() => vi.unstubAllGlobals());

describe("CSV import from the ledgers screen", () => {
  it("adds to the chosen ledger with one safety copy", async () => {
    const user = userEvent.setup();
    renderPage();
    await chooseCsv(user);
    expect(screen.getByText("destination:none")).toBeInTheDocument();

    await user.click(screen.getByText("pick home"));
    await user.click(screen.getByText("run import"));

    await waitFor(async () =>
      expect(await provider.getTransactions("home")).toHaveLength(1),
    );
    expect(await provider.getLedgers()).toHaveLength(1);
    expect(await provider.listSafetyBackups()).toHaveLength(1);
  });

  it("asks for details only for a new ledger", async () => {
    const user = userEvent.setup();
    renderPage();
    await chooseCsv(user);

    await user.click(screen.getByText("pick new"));
    await user.click(screen.getByText("run import"));
    await user.click(screen.getByText("confirm new ledger"));

    await waitFor(async () =>
      expect(await provider.getLedgers()).toHaveLength(2),
    );
    const fresh = (await provider.getLedgers()).find(
      (l) => l.name === "Fresh",
    )!;
    await waitFor(async () =>
      expect(await provider.getTransactions(fresh.id)).toHaveLength(1),
    );
  });

  it("creates no ledger when no row is usable", async () => {
    csvRows = [{ Date: "not a date", Amount: "-1" }];
    const user = userEvent.setup();
    renderPage();
    await chooseCsv(user);

    await user.click(screen.getByText("pick new"));
    await user.click(screen.getByText("run import"));
    await user.click(screen.getByText("confirm new ledger"));

    await waitFor(() =>
      expect(screen.queryByText("confirm new ledger")).toBeNull(),
    );
    expect(await provider.getLedgers()).toHaveLength(1);
  });
});
