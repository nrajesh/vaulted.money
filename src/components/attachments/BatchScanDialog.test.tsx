import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BatchScanDialog } from "./BatchScanDialog";

const saveScannedBills = vi.fn(
  async (
    _dp: unknown,
    _ledger: string,
    bills: unknown[],
    _target: unknown,
  ) => ({
    added: bills,
    billsFailed: 0,
    runId: "run-1",
  }),
);

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({
    findAttachmentsByHash: vi.fn(async () => []),
    getTransactionById: vi.fn(),
  }),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "l1", currency: "EUR" } }),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    accounts: [{ name: "Bank" }],
    vendors: [{ name: "Corner Kiosk" }],
    categories: [{ name: "Food" }],
    transactions: [
      { date: "2026-03-01", vendor: "Corner Kiosk", amount: -12.5 },
    ],
    accountCurrencyMap: new Map([["Bank", "EUR"]]),
    invalidateAllData: vi.fn(async () => undefined),
  }),
}));
vi.mock("@/hooks/useAttachments", () => ({
  useRefreshAttachments: () => vi.fn(async () => undefined),
}));
vi.mock("@/utils/attachments/convertAttachment", () => ({
  convertAttachment: vi.fn(async (f: File) => ({
    file_name: f.name,
    mime_type: "application/pdf",
    size_bytes: 3,
    original_size_bytes: 3,
    sha256: f.name === "copy.pdf" ? "a.pdf" : f.name,
    data: new ArrayBuffer(3),
  })),
}));
vi.mock("@/utils/billScan/readBillText", () => ({
  createBillReader: () => ({
    read: vi.fn(async (f: File) =>
      f.name === "blurry.pdf" ? "" : "Corner Kiosk\n2026-03-01\nTotal 12.50",
    ),
    close: vi.fn(async () => undefined),
  }),
}));
vi.mock("@/utils/billScan/saveScannedBills", () => ({
  saveScannedBills: (...args: Parameters<typeof saveScannedBills>) =>
    saveScannedBills(...args),
}));

const pdf = (name: string) =>
  new File(["x"], name, { type: "application/pdf" });

describe("BatchScanDialog", () => {
  it("reads several bills, asks about unclear ones, and adds the ticked rows", async () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <BatchScanDialog open onOpenChange={onOpenChange} />,
    );
    const input = document.body.querySelector(
      "input[type=file][multiple]",
    ) as HTMLInputElement;
    expect(container).toBeTruthy();
    fireEvent.change(input, {
      target: { files: [pdf("a.pdf"), pdf("copy.pdf"), pdf("blurry.pdf")] },
    });

    await screen.findByText(/Rows marked Check/);
    // The unreadable bill comes first and needs filling in.
    const names = [...document.body.querySelectorAll("li p:first-child")].map(
      (p) => p.textContent,
    );
    expect(names[0]).toContain("blurry.pdf");
    // Same file twice: the copy starts unticked.
    expect(
      screen.getByText("The same file is in this batch already."),
    ).toBeTruthy();
    // Same date, payee and amount as a saved purchase: only a note.
    expect(
      screen.getAllByText(/Repeat purchases happen/).length,
    ).toBeGreaterThan(0);

    // The blurry row is ticked but empty, so Add waits for it.
    const add = screen.getByRole("button", { name: /Add 2 transactions/ });
    expect((add as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: "Add blurry.pdf" }));
    const ready = screen.getByRole("button", { name: /Add 1 transaction/ });
    expect((ready as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(ready);
    await waitFor(() => expect(saveScannedBills).toHaveBeenCalled());
    const [, ledgerId, bills, target] = saveScannedBills.mock.calls[0];
    expect(ledgerId).toBe("l1");
    expect(bills).toEqual([
      expect.objectContaining({
        date: "2026-03-01",
        vendor: "Corner Kiosk",
        amount: 12.5,
      }),
    ]);
    expect(target).toEqual({
      account: "Bank",
      currency: "EUR",
      category: "Uncategorized",
    });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });
});
