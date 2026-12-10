import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import type { BackupConfig } from "@/types/dataProvider";
import BackupManager from "./BackupManager";
import { localStorageBackend, setSecretsBackend } from "@/lib/secureSecrets";

const mockGetDue = vi.fn();
const mockUpdate = vi.fn();
const mockWrite = vi.fn();
const mockShowError = vi.fn();

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({
    getDueBackupConfigs: mockGetDue,
    updateBackupConfig: mockUpdate,
  }),
}));
vi.mock("@/utils/backupUtils", () => ({
  buildBackupFile: vi.fn(
    async (_dp: unknown, options: { password?: string }) => ({
      content: options.password ? "ciphertext" : "{}",
      extension: options.password ? "lock" : "json",
    }),
  ),
}));
vi.mock("@/utils/crypto", () => ({
  encryptData: vi.fn().mockResolvedValue("ciphertext"),
}));
vi.mock("@/utils/fs-adapter", () => ({
  writeSyncFile: (...args: unknown[]) => mockWrite(...args),
}));
vi.mock("@/utils/toast", () => ({
  showSuccess: vi.fn(),
  showError: (...args: unknown[]) => mockShowError(...args),
}));

const schedule = (overrides: Partial<BackupConfig>): BackupConfig => ({
  id: "sched",
  frequency: 3_600_000,
  isActive: true,
  nextBackup: new Date(2026, 0, 1).toISOString(),
  path: "/backups",
  ...overrides,
});

describe("BackupManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ["not encrypted", schedule({ id: "plain", encrypted: false })],
    ["missing its password", schedule({ id: "lost", encrypted: true })],
  ])("pauses a schedule that is %s and writes nothing", async (_, config) => {
    mockGetDue.mockResolvedValue([config]);
    render(<BackupManager />);

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(config.id, { isActive: false }),
    );
    expect(mockShowError).toHaveBeenCalledTimes(1);
    expect(mockWrite).not.toHaveBeenCalled();
  });

  it("does nothing while the secure store is locked, so no schedule is paused", async () => {
    setSecretsBackend({
      ...localStorageBackend,
      secure: true,
      available: () => false,
    });
    mockGetDue.mockResolvedValue([schedule({ id: "locked", encrypted: true })]);
    render(<BackupManager />);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mockGetDue).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockWrite).not.toHaveBeenCalled();
    setSecretsBackend(localStorageBackend);
  });

  it("writes an encrypted .lock file for an encrypted schedule", async () => {
    mockGetDue.mockResolvedValue([
      schedule({ encrypted: true, passwordHash: "pw" }),
    ]);
    render(<BackupManager />);

    await waitFor(() => expect(mockWrite).toHaveBeenCalledTimes(1));
    const [, filename, content] = mockWrite.mock.calls[0];
    expect(filename).toMatch(/\.lock$/);
    expect(content).toBe("ciphertext");
  });
});
