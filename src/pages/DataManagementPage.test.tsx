import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DataManagementPage from "./DataManagementPage";

const mockNavigate = vi.fn();
const mockClearAllData = vi.fn().mockResolvedValue(undefined);
const mockRefreshLedgers = vi.fn().mockResolvedValue([]);
const mockGenerateDiverseDemoData = vi.fn().mockResolvedValue(undefined);
const mockClearAllTransactions = vi.fn().mockResolvedValue(undefined);
const mockHandleClearAllFilters = vi.fn();

vi.mock("@/components/attachments/AttachmentStorageNote", () => ({
  AttachmentStorageNote: () => null,
}));
const router = vi.hoisted(() => ({ tab: "manual" }));
const mockSetSearchParams = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useSearchParams: () => [
    new URLSearchParams(router.tab ? { tab: router.tab } : {}),
    mockSetSearchParams,
  ],
}));
vi.mock("@/components/backup/ScheduledBackups", () => ({
  default: () => <div>Scheduled backups panel</div>,
}));
vi.mock("@/components/backup/SafetyBackups", () => ({
  default: () => <div>Safety backups panel</div>,
}));

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({
    clearAllData: mockClearAllData,
    getLedgers: async () => [],
  }),
}));

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    generateDiverseDemoData: mockGenerateDiverseDemoData,
    clearAllTransactions: mockClearAllTransactions,
  }),
}));

vi.mock("@/hooks/transactions/useTransactionFilters", () => ({
  useTransactionFilters: () => ({
    handleClearAllFilters: mockHandleClearAllFilters,
  }),
}));

vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({
    refreshLedgers: mockRefreshLedgers,
  }),
}));

vi.mock("@/utils/toast", () => ({
  showSuccess: vi.fn(),
  showError: vi.fn(),
}));

vi.mock("@/components/dialogs/PasswordDialog", () => ({
  default: () => null,
}));

vi.mock("@/components/dialogs/ConfirmationDialog", () => ({
  default: ({
    title,
    confirmText,
    onConfirm,
  }: {
    title: string;
    confirmText?: string;
    onConfirm: () => void;
  }) => (
    <button onClick={onConfirm} data-testid={`confirm-${confirmText || title}`}>
      {confirmText || title}
    </button>
  ),
}));

vi.mock("@/components/dialogs/ResetDataDialog", () => ({
  default: ({ onConfirm }: { onConfirm: (keep: boolean) => void }) => (
    <button onClick={() => onConfirm(true)} data-testid="confirm-Reset Data">
      Reset Data
    </button>
  ),
}));

describe("DataManagementPage reset flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses transactions reset flow without direct provider reset", async () => {
    render(<DataManagementPage />);

    fireEvent.click(screen.getByTestId("confirm-Reset Data"));

    await waitFor(() => {
      expect(mockClearAllTransactions).toHaveBeenCalledTimes(1);
    });
    expect(mockClearAllData).not.toHaveBeenCalled();
  });
});

describe("DataManagementPage buttons on a phone (F21)", () => {
  it("lays Export JSON, Export encrypted and Import JSON out as a two-column grid", () => {
    render(<DataManagementPage />);
    const exportJson = screen.getByRole("button", { name: "Export JSON" });
    const encrypted = screen.getByRole("button", { name: "Export encrypted" });
    const importJson = screen.getByRole("button", { name: "Import JSON" });
    const grid = exportJson.parentElement as HTMLElement;
    expect(grid).toBe(encrypted.parentElement);
    expect(grid).toBe(importJson.parentElement);
    expect(grid.className).toContain("grid-cols-2");
    // Import takes the second row whole, so no button leaves a half row empty.
    expect(importJson.className).toContain("col-span-2");
    // Long labels wrap instead of being cut, and every button is 44px.
    for (const button of [exportJson, encrypted, importJson]) {
      expect(button.className).toContain("whitespace-normal");
      expect(button.className).toContain("min-h-11");
    }
  });
});

describe("Backup and data tabs", () => {
  it("opens on Automatic, with the scheduled and safety backups", () => {
    router.tab = "";
    render(<DataManagementPage />);
    expect(screen.getByRole("tab", { name: "Automatic" })).toHaveAttribute(
      "data-state",
      "active",
    );
    expect(screen.getByText("Scheduled backups panel")).toBeInTheDocument();
    expect(screen.getByText("Safety backups panel")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Export JSON" })).toBeNull();
    router.tab = "manual";
  });

  it("offers exactly Automatic, Manual and Reset & demo", () => {
    render(<DataManagementPage />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Automatic",
      "Manual",
      "Reset & demo",
    ]);
  });

  it("shows the reset and demo cards on their tab", () => {
    router.tab = "reset";
    render(<DataManagementPage />);
    expect(
      screen.getByRole("button", { name: "Generate data" }),
    ).toBeInTheDocument();
    router.tab = "manual";
  });
});
