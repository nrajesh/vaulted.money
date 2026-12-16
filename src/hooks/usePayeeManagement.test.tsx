import * as React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePayeeManagement } from "./usePayeeManagement";

const ensurePayeeExists = vi.fn().mockResolvedValue("payee-id");
const invalidateAllData = vi.fn().mockResolvedValue(undefined);

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({ ensurePayeeExists }),
}));

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({ invalidateAllData, deleteEntity: vi.fn() }),
}));

vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "ledger-1", currency: "EUR" } }),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock("@/utils/toast", () => ({
  showError: vi.fn(),
  showSuccess: vi.fn(),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe("usePayeeManagement - CSV batch import", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("persists each imported vendor via ensurePayeeExists", async () => {
    const { result } = renderHook(() => usePayeeManagement(false), { wrapper });

    await result.current.batchUpsertPayeesMutation.mutateAsync([
      { name: "Acme" },
      { name: "Globex" },
    ]);

    await waitFor(() => {
      expect(ensurePayeeExists).toHaveBeenCalledTimes(2);
    });
    expect(ensurePayeeExists).toHaveBeenCalledWith(
      "Acme",
      false,
      "ledger-1",
      expect.any(Object),
    );
    expect(ensurePayeeExists).toHaveBeenCalledWith(
      "Globex",
      false,
      "ledger-1",
      expect.any(Object),
    );
  });

  it("persists imported accounts with currency and starting balance", async () => {
    const { result } = renderHook(() => usePayeeManagement(true), { wrapper });

    await result.current.batchUpsertPayeesMutation.mutateAsync([
      {
        name: "Checking",
        currency: "EUR",
        starting_balance: 500,
        remarks: "Main",
      },
    ]);

    await waitFor(() => {
      expect(ensurePayeeExists).toHaveBeenCalledTimes(1);
    });
    expect(ensurePayeeExists).toHaveBeenCalledWith(
      "Checking",
      true,
      "ledger-1",
      expect.objectContaining({
        currency: "EUR",
        startingBalance: 500,
        remarks: "Main",
      }),
    );
  });

  it("reads a semicolon file, waits for the column picker, then imports", async () => {
    const { result } = renderHook(() => usePayeeManagement(true), { wrapper });
    const csv = [
      "Account Name;Status;Group Name;Currency;Starting Balance;Remarks",
      "ABN Checking;Open;Primary;EUR;3.697,61;Main",
      "ABN Savings;Open;Savings;EUR;1.300,00;",
      ";;;;Approx. Available EUR;",
    ].join("\n");
    const file = new File([csv], "accounts.csv", { type: "text/csv" });

    act(() => {
      result.current.handleFileChange({
        target: { files: [file] },
      } as unknown as React.ChangeEvent<HTMLInputElement>);
    });

    await waitFor(() => {
      expect(result.current.pendingAccountCsv?.fileName).toBe("accounts.csv");
    });
    // Nothing is saved until the columns are confirmed.
    expect(ensurePayeeExists).not.toHaveBeenCalled();
    expect(result.current.pendingAccountCsv?.headers).toContain("Group Name");

    act(() => {
      result.current.confirmAccountCsv({
        name: "Account Name",
        currency: "Currency",
        startingBalance: "Starting Balance",
        group: "Group Name",
      });
    });

    await waitFor(() => {
      expect(ensurePayeeExists).toHaveBeenCalledTimes(2);
    });
    expect(result.current.pendingAccountCsv).toBeNull();
    expect(ensurePayeeExists).toHaveBeenCalledWith(
      "ABN Checking",
      true,
      "ledger-1",
      expect.objectContaining({
        currency: "EUR",
        startingBalance: 3697.61,
        type: "Checking",
      }),
    );
    expect(ensurePayeeExists).toHaveBeenCalledWith(
      "ABN Savings",
      true,
      "ledger-1",
      expect.objectContaining({ startingBalance: 1300, type: "Savings" }),
    );
  });

  it("gives accounts without a currency column the ledger's currency", async () => {
    const { result } = renderHook(() => usePayeeManagement(true), { wrapper });
    const file = new File(["Name,Balance\nPot,5"], "a.csv", {
      type: "text/csv",
    });
    act(() => {
      result.current.handleFileChange({
        target: { files: [file] },
      } as unknown as React.ChangeEvent<HTMLInputElement>);
    });
    await waitFor(() =>
      expect(result.current.pendingAccountCsv).not.toBeNull(),
    );
    act(() => {
      result.current.confirmAccountCsv({
        name: "Name",
        startingBalance: "Balance",
      });
    });
    await waitFor(() => expect(ensurePayeeExists).toHaveBeenCalledTimes(1));
    expect(ensurePayeeExists).toHaveBeenCalledWith(
      "Pot",
      true,
      "ledger-1",
      expect.objectContaining({ currency: "EUR", startingBalance: 5 }),
    );
  });

  it("imports nothing when the column picker is cancelled", async () => {
    const { result } = renderHook(() => usePayeeManagement(true), { wrapper });
    const file = new File(["Name,Balance\nPot,5"], "a.csv", {
      type: "text/csv",
    });
    act(() => {
      result.current.handleFileChange({
        target: { files: [file] },
      } as unknown as React.ChangeEvent<HTMLInputElement>);
    });
    await waitFor(() =>
      expect(result.current.pendingAccountCsv).not.toBeNull(),
    );
    act(() => result.current.cancelAccountCsv());
    expect(result.current.pendingAccountCsv).toBeNull();
    expect(ensurePayeeExists).not.toHaveBeenCalled();
  });
});
