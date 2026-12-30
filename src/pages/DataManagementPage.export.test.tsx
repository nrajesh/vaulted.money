import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import DataManagementPage from "./DataManagementPage";
import { showSuccess, showWarning } from "@/utils/toast";

const phone = vi.hoisted(() => ({ native: true }));
const writeFile = vi.hoisted(() => vi.fn());
const provider = vi.hoisted(() => ({
  exportData: vi.fn(async () => ({ transactions: [] })),
  exportAttachments: vi.fn(),
  listAttachmentsWithoutFile: vi.fn(),
}));

vi.mock("@capacitor/core", async (original) => ({
  ...(await original<typeof import("@capacitor/core")>()),
  Capacitor: {
    isNativePlatform: () => phone.native,
    getPlatform: () => (phone.native ? "ios" : "web"),
  },
}));
vi.mock("@capacitor/filesystem", () => ({
  Filesystem: { writeFile },
  Directory: { Documents: "DOCUMENTS" },
  Encoding: { UTF8: "utf8" },
}));
vi.mock("@capacitor/share", () => ({ Share: { share: vi.fn() } }));
vi.mock("@/utils/toast", () => ({
  showSuccess: vi.fn(),
  showError: vi.fn(),
  showWarning: vi.fn(),
}));
vi.mock("react-router-dom", () => ({
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams({ tab: "manual" }), vi.fn()],
}));
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => provider,
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({}),
}));
vi.mock("@/hooks/transactions/useTransactionFilters", () => ({
  useTransactionFilters: () => ({}),
}));
vi.mock("@/contexts/LedgerContext", () => ({ useLedger: () => ({}) }));
vi.mock("@/hooks/useBackupImport", () => ({
  useBackupImport: () => ({ importFile: vi.fn(), backupImportDialogs: null }),
}));
vi.mock("@/components/attachments/AttachmentStorageNote", () => ({
  AttachmentStorageNote: () => null,
}));
vi.mock("@/components/backup/ScheduledBackups", () => ({
  default: () => null,
}));
vi.mock("@/components/backup/SafetyBackups", () => ({ default: () => null }));

const bill = (id: string) => ({
  info: {
    id,
    ledger_id: "l1",
    transaction_id: `t-${id}`,
    file_name: "bill.jpg",
    mime_type: "image/jpeg",
    size_bytes: 3,
    original_size_bytes: 3,
    sha256: "a".repeat(64),
    created_at: "2026-12-26T18:26:59.305Z",
  },
  data: new Uint8Array([1, 2, 3]).buffer,
});

const exportNow = () => {
  render(<DataManagementPage />);
  fireEvent.click(screen.getByRole("button", { name: "Export backup" }));
};

describe("Export backup says what was saved and where", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("__APP_VERSION__", "2.8.0");
    phone.native = true;
    writeFile.mockResolvedValue({ uri: "file:///backup" });
    provider.exportAttachments.mockResolvedValue([bill("a"), bill("b")]);
    provider.listAttachmentsWithoutFile.mockResolvedValue([]);
  });

  it("gives one message on a phone: the number of bills and the place", async () => {
    exportNow();
    await waitFor(() => expect(showSuccess).toHaveBeenCalled());
    const file = writeFile.mock.calls[0][0];
    expect(file.path).toMatch(/\.zip$/);
    // A zip is written as bytes (base64), never as text.
    expect(file.encoding).toBeUndefined();
    expect(atob(file.data).slice(0, 2)).toBe("PK");
    expect(showSuccess).toHaveBeenCalledExactlyOnceWith(
      "Backup saved with 2 attached bills.",
      expect.objectContaining({
        description: `Saved in Files, On My iPhone, Vaulted Money: ${file.path}`,
      }),
    );
    expect(showWarning).not.toHaveBeenCalled();
  });

  it("says when a bill has not reached this device and is left out", async () => {
    provider.listAttachmentsWithoutFile.mockResolvedValue([{ id: "c" }]);
    exportNow();
    await waitFor(() =>
      expect(showWarning).toHaveBeenCalledWith(
        "1 attached bill is not on this device yet, so it is not in the backup.",
      ),
    );
  });

  it("names the file in a browser that can only download it", async () => {
    phone.native = false;
    provider.exportAttachments.mockResolvedValue([]);
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    exportNow();
    await waitFor(() =>
      expect(showSuccess).toHaveBeenCalledExactlyOnceWith(
        expect.stringMatching(
          /^Backup sent to your browser's downloads: budget_backup_.*\.json$/,
        ),
      ),
    );
  });
});
