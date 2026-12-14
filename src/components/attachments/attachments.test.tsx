import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { db } from "@/lib/dexieDB";

const dataProvider = new LocalDataProvider();
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => dataProvider,
}));

const convertAttachment = vi.fn();
vi.mock("@/utils/attachments/convertAttachment", async () => {
  const errors = await import("@/utils/attachments/errors");
  return { ...errors, convertAttachment };
});

const { AttachmentButton } = await import("./AttachmentButton");
const { AttachmentViewerDialog } = await import("./AttachmentViewerDialog");
const { AttachmentField } = await import("./AttachmentField");
const { useFileDrop } = await import("./useFileDrop");
const { AttachmentTooLargeError } = await import("@/utils/attachments/errors");
type Change = import("./AttachmentField").AttachmentChange;

const wrap = (ui: ReactNode) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {ui}
    </QueryClientProvider>,
  );

beforeEach(async () => {
  vi.clearAllMocks();
  await db.open();
  await Promise.all(db.tables.map((t) => t.clear()));
  // Always stub object URLs. Vitest 5.1 supplies its own createObjectURL,
  // which cannot read jsdom 31.3's Blob bytes and throws; these tests only
  // need a URL to put in an <img>, not the bytes behind it.
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => "blob:test");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AttachmentButton", () => {
  it("is a named button that opens without reaching the row", () => {
    const onOpen = vi.fn();
    const onRow = vi.fn();
    render(
      <div onClick={onRow}>
        <AttachmentButton payee="Bakery" onOpen={onOpen} />
      </div>,
    );
    const button = screen.getByRole("button", {
      name: "View attached bill: Bakery",
    });
    expect(button).toHaveClass("touch-target");
    fireEvent.click(button);
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onRow).not.toHaveBeenCalled();
  });
});

describe("AttachmentViewerDialog", () => {
  it("shows an image bill with its name and size", async () => {
    const t = await dataProvider.addTransaction({
      user_id: "l1",
      date: "2026-01-02",
      amount: -5,
      currency: "EUR",
      account: "Bank",
      vendor: "Bakery",
      category: "Food",
    });
    await dataProvider.saveAttachment({
      transaction_id: t.id,
      file_name: "bill.webp",
      mime_type: "image/webp",
      size_bytes: 2048,
      original_size_bytes: 9000,
      sha256: "x",
      data: new Uint8Array([1, 2]).buffer,
    });
    wrap(
      <AttachmentViewerDialog
        transactionId={t.id}
        payee="Bakery"
        onOpenChange={() => {}}
      />,
    );
    expect(
      await screen.findByRole("img", { name: "Bill: Bakery" }),
    ).toBeTruthy();
    expect(screen.getByText(/bill\.webp · 2 KB/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Download/ })).toBeTruthy();
  });

  it("says quietly when the file is missing", async () => {
    wrap(
      <AttachmentViewerDialog
        transactionId="gone"
        payee="Bakery"
        onOpenChange={() => {}}
      />,
    );
    expect(await screen.findByText(/This file is not available/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Download/ })).toBeNull();
  });

  it("closes on Escape", async () => {
    const onOpenChange = vi.fn();
    wrap(
      <AttachmentViewerDialog
        transactionId="gone"
        payee="Bakery"
        onOpenChange={onOpenChange}
      />,
    );
    fireEvent.keyDown(await screen.findByRole("dialog"), { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

const FieldHarness = ({
  existing = null,
  onChange,
}: {
  existing?: Parameters<typeof AttachmentField>[0]["existing"];
  onChange: (c: Change) => void;
}) => {
  const [change, setChange] = useState<Change>({ kind: "keep" });
  return (
    <AttachmentField
      existing={existing}
      change={change}
      onChange={(c) => {
        setChange(c);
        onChange(c);
      }}
    />
  );
};

const pickFile = (file: File) =>
  fireEvent.change(screen.getByTestId("attachment-input"), {
    target: { files: [file] },
  });

describe("AttachmentField", () => {
  it("converts a picked file and shows its name and size", async () => {
    const onChange = vi.fn();
    convertAttachment.mockResolvedValue({
      file_name: "photo.webp",
      mime_type: "image/webp",
      size_bytes: 300 * 1024,
      original_size_bytes: 4_000_000,
      sha256: "h",
      data: new ArrayBuffer(1),
    });
    render(<FieldHarness onChange={onChange} />);
    pickFile(new File(["x"], "photo.jpg", { type: "image/jpeg" }));
    expect(await screen.findByText(/photo\.webp/)).toBeTruthy();
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "set" }),
    );
    expect(screen.getByRole("button", { name: "Replace" })).toBeTruthy();
  });

  it("explains a file that is too large and keeps nothing", async () => {
    const onChange = vi.fn();
    convertAttachment.mockRejectedValue(
      new AttachmentTooLargeError(30 * 1024 * 1024),
    );
    render(<FieldHarness onChange={onChange} />);
    pickFile(new File(["x"], "huge.jpg", { type: "image/jpeg" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /30 MB\. Files up to 25 MB/,
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it("asks before removing", async () => {
    const onChange = vi.fn();
    render(
      <FieldHarness
        onChange={onChange}
        existing={{
          id: "a",
          transaction_id: "t",
          ledger_id: "l",
          file_name: "old.pdf",
          mime_type: "application/pdf",
          size_bytes: 10,
          original_size_bytes: 10,
          sha256: "h",
          created_at: "",
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(onChange).not.toHaveBeenCalled();
    const confirm = await screen.findByRole("alertdialog");
    fireEvent.click(
      Array.from(confirm.querySelectorAll("button")).find(
        (b) => b.textContent === "Remove",
      )!,
    );
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({ kind: "remove" }),
    );
    expect(screen.getByRole("button", { name: /Attach file/ })).toBeTruthy();
  });
});

describe("dropping a file on a transaction", () => {
  const DropTarget = ({ onFile }: { onFile: (f: File) => void }) => {
    const { dropping, dropProps } = useFileDrop(onFile);
    return (
      <div
        data-testid="target"
        data-dropping={dropping || undefined}
        {...dropProps}
      />
    );
  };
  const files = (file: File, types = ["Files"]) => ({
    dataTransfer: { types, files: [file], dropEffect: "none" },
  });

  it("highlights while a file is over it and hands the file over on drop", () => {
    const onFile = vi.fn();
    render(<DropTarget onFile={onFile} />);
    const target = screen.getByTestId("target");
    const file = new File(["x"], "lunch.jpg", { type: "image/jpeg" });
    fireEvent.dragEnter(target, files(file));
    expect(target).toHaveAttribute("data-dropping");
    fireEvent.drop(target, files(file));
    expect(target).not.toHaveAttribute("data-dropping");
    expect(onFile).toHaveBeenCalledWith(file);
  });

  it("ignores drags that carry no file", () => {
    const onFile = vi.fn();
    render(<DropTarget onFile={onFile} />);
    const target = screen.getByTestId("target");
    const file = new File(["x"], "a.txt");
    fireEvent.dragEnter(target, files(file, ["text/plain"]));
    fireEvent.drop(target, files(file, ["text/plain"]));
    expect(target).not.toHaveAttribute("data-dropping");
    expect(onFile).not.toHaveBeenCalled();
  });
});
