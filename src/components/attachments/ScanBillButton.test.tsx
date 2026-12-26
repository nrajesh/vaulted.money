import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ScanBillButton } from "./ScanBillButton";

const findAttachmentsByHash = vi.fn();
const getTransactionById = vi.fn();

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({ findAttachmentsByHash, getTransactionById }),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "l1" } }),
}));
vi.mock("@/utils/attachments/convertAttachment", () => ({
  convertAttachment: vi.fn(async () => ({
    file_name: "bill.webp",
    mime_type: "image/webp",
    size_bytes: 3,
    original_size_bytes: 3,
    sha256: "same-hash",
    data: new ArrayBuffer(3),
  })),
}));
vi.mock("@/utils/billScan/readBillText", () => ({
  readBillText: vi.fn(async () => "Corner Kiosk\n2026-03-01\nTotal 12.50"),
}));

const pick = (container: HTMLElement) => {
  const input = container.querySelector("input[type=file]")!;
  fireEvent.change(input, {
    target: { files: [new File(["x"], "bill.jpg", { type: "image/jpeg" })] },
  });
};

describe("ScanBillButton", () => {
  it("reads the bill and hands back the fields and the file, without saving", async () => {
    findAttachmentsByHash.mockResolvedValue([]);
    const onScanned = vi.fn();
    const { container } = render(
      <ScanBillButton payees={[]} onScanned={onScanned} />,
    );
    expect(screen.getByRole("button", { name: /scan bill/i })).toBeTruthy();
    pick(container);
    await waitFor(() => expect(onScanned).toHaveBeenCalled());
    const result = onScanned.mock.calls[0][0];
    expect(result.fields.amount.value).toBe(12.5);
    expect(result.fields.payee).toMatchObject({ value: "Corner Kiosk" });
    expect(result.file.sha256).toBe("same-hash");
    expect(result.alreadyAttachedTo).toBeUndefined();
    expect(screen.getByRole("status").textContent).toMatch(
      /scan complete.*amount/i,
    );
  });

  it("says where the same file is already attached (by hash only)", async () => {
    findAttachmentsByHash.mockResolvedValue([{ transaction_id: "t9" }]);
    getTransactionById.mockResolvedValue({
      vendor: "Corner Kiosk",
      date: "2026-03-01",
    });
    const onScanned = vi.fn();
    const { container } = render(
      <ScanBillButton payees={[]} onScanned={onScanned} />,
    );
    pick(container);
    await waitFor(() => expect(onScanned).toHaveBeenCalled());
    expect(findAttachmentsByHash).toHaveBeenCalledWith("l1", "same-hash");
    expect(onScanned.mock.calls[0][0].alreadyAttachedTo.vendor).toBe(
      "Corner Kiosk",
    );
  });

  it("drops a scan that finishes after the dialog closed", async () => {
    findAttachmentsByHash.mockResolvedValue([]);
    const onScanned = vi.fn();
    const { container, unmount } = render(
      <ScanBillButton payees={[]} onScanned={onScanned} />,
    );
    pick(container);
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(onScanned).not.toHaveBeenCalled();
  });
});
