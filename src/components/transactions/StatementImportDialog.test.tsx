import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StatementImportDialog } from "./StatementImportDialog";

const saveStatementRows = vi.fn(
  async (_dp: unknown, _ledger: string, rows: unknown[], _target: unknown) => ({
    added: rows,
    runId: "run-1",
  }),
);
const readStatementPdf = vi.fn();

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({}),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "l1", currency: "EUR" } }),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    accounts: [{ name: "Current" }],
    vendors: [{ name: "Green Grocer" }],
    categories: [],
    // Already entered by hand: the matching statement row starts unticked.
    transactions: [
      {
        account: "Current",
        date: "2026-03-05T12:00:00.000Z",
        amount: -42.5,
      },
    ],
    accountCurrencyMap: new Map([["Current", "EUR"]]),
    invalidateAllData: vi.fn(async () => undefined),
  }),
}));
vi.mock("@/utils/statementImport/readStatementPdf", async (original) => ({
  ...(await original<object>()),
  readStatementPdf: (...args: unknown[]) => readStatementPdf(...args),
}));
vi.mock("@/utils/statementImport/saveStatementRows", async (original) => ({
  ...(await original<object>()),
  saveStatementRows: (...args: Parameters<typeof saveStatementRows>) =>
    saveStatementRows(...args),
}));

const cell = (text: string, x: number, y: number) => ({
  text,
  x,
  y,
  height: 4,
});

const pages = [
  [
    cell("Date", 20, 700),
    cell("Description", 100, 700),
    cell("Amount", 300, 700),
    cell("Balance", 400, 700),
    cell("2026-03-01", 20, 695),
    cell("Opening balance", 100, 695),
    cell("0.00", 300, 695),
    cell("0.00", 400, 695),
    cell("2026-03-04", 20, 690),
    cell("Salary Example Ltd", 100, 690),
    cell("1,000.00", 300, 690),
    cell("1,000.00", 400, 690),
    cell("2026-03-05", 20, 680),
    cell("Card payment Green Grocer", 100, 680),
    cell("42.50", 300, 680),
    cell("957.50", 400, 680),
  ],
];

const passwordError = (code: number) =>
  Object.assign(new Error("password"), { name: "PasswordException", code });

describe("StatementImportDialog", () => {
  it("asks for the password, then adds the rows not already in the account", async () => {
    readStatementPdf
      .mockRejectedValueOnce(passwordError(1))
      .mockRejectedValueOnce(passwordError(2))
      .mockResolvedValueOnce({ pages, pageCount: 1 });
    render(<StatementImportDialog open onOpenChange={vi.fn()} />);
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [new File(["x"], "statement.pdf", { type: "application/pdf" })],
      },
    });

    const password = await screen.findByLabelText(/protected/i);
    fireEvent.change(password, { target: { value: "wrong" } });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/did not open/i);
    fireEvent.change(screen.getByLabelText(/protected/i), {
      target: { value: "right" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    expect(await screen.findByText(/2 transactions found/)).toBeInTheDocument();
    expect(readStatementPdf).toHaveBeenLastCalledWith(
      expect.any(ArrayBuffer),
      "right",
    );
    // The grocer payment is already in Current, so only the salary is added.
    const add = await screen.findByRole("button", {
      name: "Add 1 transaction",
    });
    fireEvent.click(add);
    await waitFor(() => expect(saveStatementRows).toHaveBeenCalled());
    const [, ledger, rows, target] = saveStatementRows.mock.calls[0];
    expect(ledger).toBe("l1");
    expect(rows).toEqual([
      expect.objectContaining({ vendor: "Salary Example Ltd", amount: 1000 }),
    ]);
    expect(target).toEqual({
      account: "Current",
      currency: "EUR",
      category: "Uncategorized",
    });
  });
});
