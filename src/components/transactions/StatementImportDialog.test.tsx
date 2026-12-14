import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StatementImportDialog } from "./StatementImportDialog";

const saveStatementRows = vi.fn(
  async (_dp: unknown, _ledger: string, rows: unknown[], _target: unknown) => ({
    added: rows,
    runId: "run-1",
  }),
);
const readStatementPdf = vi.fn();

let cardAccount = false;
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({
    getAllAccounts: vi.fn(async () => [
      { id: "acc-1", type: cardAccount ? "Credit Card" : "Checking" },
    ]),
  }),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "l1", currency: "EUR" } }),
}));
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    accounts: [{ name: "Current", account_id: "acc-1" }],
    vendors: [{ name: "Green Grocer" }],
    categories: [{ id: "c1", name: "Groceries" }],
    subCategories: [],
    // Already entered by hand: the matching statement row starts unticked.
    transactions: [
      {
        account: "Current",
        date: "2026-03-05T12:00:00.000Z",
        amount: -42.5,
      },
      // Older, in another account: the grocer's category is copied from it.
      {
        id: "t-old",
        account: "Savings",
        vendor: "Green Grocer",
        category: "Groceries",
        date: "2026-01-10T12:00:00.000Z",
        amount: -10,
      },
    ],
    accountCurrencyMap: new Map([["Current", "EUR"]]),
    invalidateAllData: vi.fn(async () => undefined),
  }),
}));
const autoCategorizeBulk = vi.fn();
vi.mock("@/hooks/useAIConfig", () => ({
  useAIConfig: () => ({
    config: {
      provider: { id: "p1", name: "OpenAI", type: "OPENAI" },
      apiKey: "test-key",
    },
  }),
}));
vi.mock("@/utils/aiModels", async (original) => ({
  ...(await original<object>()),
  isAiReady: () => true,
}));
vi.mock("@/utils/aiConsent", async (original) => ({
  ...(await original<object>()),
  requestAiConsent: vi.fn(async () => true),
}));
vi.mock("@/hooks/useAutoCategorize", async (original) => ({
  ...(await original<object>()),
  useAutoCategorize: () => ({ autoCategorizeBulk }),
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

// cmdk (the account and category search boxes) measures its list with these;
// jsdom has neither.
beforeEach(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});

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

  it("takes a new account, a category per row and AI suggestions", async () => {
    saveStatementRows.mockClear();
    autoCategorizeBulk.mockResolvedValueOnce({
      "Salary Example Ltd": { categoryName: "Income", subCategoryName: "Pay" },
    });
    readStatementPdf.mockResolvedValueOnce({ pages, pageCount: 1 });
    render(<StatementImportDialog open onOpenChange={vi.fn()} />);
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [new File(["x"], "statement.pdf", { type: "application/pdf" })],
      },
    });
    expect(await screen.findByText(/2 transactions found/)).toBeInTheDocument();

    // The grocer had a category before; the salary has none yet.
    expect(screen.getByText("as before")).toBeInTheDocument();

    // A new account can be typed; the grocer is not in it, so both rows tick.
    const account = screen.getByPlaceholderText("Pick or type a new account");
    fireEvent.focus(account);
    fireEvent.change(account, { target: { value: "Wise" } });
    fireEvent.click(
      await screen.findByRole("option", { name: 'Create "Wise"' }),
    );
    await screen.findByRole("button", { name: "Add 2 transactions" });

    // Only the payee still without a category is sent to the AI.
    fireEvent.click(
      screen.getByRole("button", { name: "Suggest categories with AI" }),
    );
    await waitFor(() =>
      expect(autoCategorizeBulk).toHaveBeenCalledWith(
        ["Salary Example Ltd"],
        expect.any(Array),
        expect.any(Array),
      ),
    );
    expect(await screen.findByText("AI")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add 2 transactions" }));
    await waitFor(() => expect(saveStatementRows).toHaveBeenCalled());
    const [, , rows, target] = saveStatementRows.mock.calls[0];
    expect(target).toEqual(expect.objectContaining({ account: "Wise" }));
    expect(rows).toEqual([
      expect.objectContaining({
        vendor: "Salary Example Ltd",
        category: "Income",
        sub_category: "Pay",
      }),
      expect.objectContaining({
        vendor: "Green Grocer",
        category: "Groceries",
      }),
    ]);
  });

  it("reads a rising balance as spending on a credit card", async () => {
    cardAccount = true;
    saveStatementRows.mockClear();
    readStatementPdf.mockResolvedValueOnce({
      pages: [
        [
          cell("2026-04-01", 20, 700),
          cell("Opening balance", 100, 700),
          cell("0.00", 300, 700),
          cell("0.00", 400, 700),
          cell("2026-04-02", 20, 690),
          cell("Book Nook", 100, 690),
          cell("12.00", 300, 690),
          cell("12.00", 400, 690),
        ],
      ],
      pageCount: 1,
    });
    render(<StatementImportDialog open onOpenChange={vi.fn()} />);
    // Let the account kinds load before the statement is read.
    await new Promise((resolve) => setTimeout(resolve, 0));
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [new File(["x"], "card.pdf", { type: "application/pdf" })],
      },
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "Add 1 transaction" }),
    );
    await waitFor(() => expect(saveStatementRows).toHaveBeenCalled());
    expect(saveStatementRows.mock.calls[0][2]).toEqual([
      expect.objectContaining({ vendor: "Book Nook", amount: -12 }),
    ]);
    cardAccount = false;
  });

  it("uses the card kind found after the file was picked", async () => {
    cardAccount = true;
    saveStatementRows.mockClear();
    readStatementPdf.mockResolvedValueOnce({
      pages: [
        [
          cell("2026-04-01", 20, 700),
          cell("Opening balance", 100, 700),
          cell("0.00", 300, 700),
          cell("0.00", 400, 700),
          cell("2026-04-02", 20, 690),
          cell("Book Nook", 100, 690),
          cell("12.00", 300, 690),
          cell("12.00", 400, 690),
        ],
      ],
      pageCount: 1,
    });
    render(<StatementImportDialog open onOpenChange={vi.fn()} />);
    // The file is picked at once, before the account kinds have loaded.
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [new File(["x"], "card.pdf", { type: "application/pdf" })],
      },
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "Add 1 transaction" }),
    );
    await waitFor(() => expect(saveStatementRows).toHaveBeenCalled());
    expect(saveStatementRows.mock.calls[0][2]).toEqual([
      expect.objectContaining({ amount: -12 }),
    ]);
    cardAccount = false;
  });
});
