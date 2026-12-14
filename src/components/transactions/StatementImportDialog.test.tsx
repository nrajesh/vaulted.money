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
      screen.getByRole("button", {
        name: "Suggest categories for ticked rows",
      }),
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

  // Thirty shops with no balance column: in or out cannot be settled, so
  // every row needs a look.
  const manyRows = () => {
    const cells = [
      cell("Date", 20, 900),
      cell("Description", 100, 900),
      cell("Amount", 300, 900),
    ];
    for (let i = 1; i <= 30; i += 1) {
      const y = 900 - i * 10;
      const day = String((i % 28) + 1).padStart(2, "0");
      cells.push(
        cell(`2026-05-${day}`, 20, y),
        cell(`Shop ${String(i).padStart(2, "0")}`, 100, y),
        cell(`${i}.00`, 300, y),
      );
    }
    return [cells];
  };
  const openMany = async () => {
    readStatementPdf.mockResolvedValueOnce({ pages: manyRows(), pageCount: 1 });
    render(<StatementImportDialog open onOpenChange={vi.fn()} />);
    fireEvent.change(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      {
        target: {
          files: [new File(["x"], "may.pdf", { type: "application/pdf" })],
        },
      },
    );
    expect(
      await screen.findByText(/30 transactions found/),
    ).toBeInTheDocument();
  };

  it("marks rows that need a look in red, with the reason, and selects all", async () => {
    await openMany();
    expect(
      screen.getByText("30 rows need a look. They are marked in red."),
    ).toBeInTheDocument();
    expect(screen.getAllByText("In or out is unclear")).toHaveLength(30);
    expect(document.querySelectorAll("[data-statement-check]")).toHaveLength(
      30,
    );

    const selectAll = screen.getByRole("checkbox", {
      name: /Select all \(30 of 30 ticked\)/,
    });
    fireEvent.click(selectAll);
    expect(
      await screen.findByRole("button", { name: "Add 0 transactions" }),
    ).toBeDisabled();
    fireEvent.click(
      screen.getByRole("checkbox", { name: /Select all \(0 of 30 ticked\)/ }),
    );
    expect(
      await screen.findByRole("button", { name: "Add 30 transactions" }),
    ).toBeInTheDocument();
  });

  it("asks the AI in batches and keeps what came when stopped", async () => {
    autoCategorizeBulk.mockReset();
    autoCategorizeBulk.mockImplementationOnce(async (payees: string[]) =>
      Object.fromEntries(
        payees.map((payee) => [payee, { categoryName: "Groceries" }]),
      ),
    );
    // The second batch never answers: Stop must not wait for it.
    autoCategorizeBulk.mockImplementationOnce(() => new Promise(() => {}));
    await openMany();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Suggest categories for ticked rows",
      }),
    );
    expect(
      await screen.findByText("Suggesting categories: 25 of 30 payees"),
    ).toBeInTheDocument();
    expect(autoCategorizeBulk).toHaveBeenCalledTimes(2);
    expect(autoCategorizeBulk.mock.calls[0][0]).toHaveLength(25);
    expect(autoCategorizeBulk.mock.calls[1][0]).toHaveLength(5);

    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    await waitFor(() =>
      expect(screen.queryByText(/Suggesting categories:/)).toBeNull(),
    );
    // The first batch's answers stay.
    expect(screen.getAllByText("AI")).toHaveLength(25);

    // A new run after Stop does not wake the stopped one: only the new
    // run's own batches are sent.
    autoCategorizeBulk.mockImplementation(() => new Promise(() => {}));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Suggest categories for ticked rows",
      }),
    );
    await screen.findByText(/Suggesting categories:/);
    expect(autoCategorizeBulk).toHaveBeenCalledTimes(3);
    autoCategorizeBulk.mockReset();
  });

  it("says why Add is off, and turns it on once the row is fixed or unticked", async () => {
    readStatementPdf.mockResolvedValueOnce({
      pages: [
        [
          cell("Date", 20, 700),
          cell("Description", 100, 700),
          cell("Amount", 300, 700),
          cell("Balance", 400, 700),
          cell("2026-06-01", 20, 695),
          cell("Opening balance", 100, 695),
          cell("0.00", 300, 695),
          cell("100.00", 400, 695),
          cell("2026-06-02", 20, 690),
          cell("-30.00", 300, 690),
          cell("70.00", 400, 690),
        ],
      ],
      pageCount: 1,
    });
    render(<StatementImportDialog open onOpenChange={vi.fn()} />);
    fireEvent.change(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      {
        target: {
          files: [new File(["x"], "june.pdf", { type: "application/pdf" })],
        },
      },
    );
    expect(await screen.findByText("No payee found")).toBeInTheDocument();
    expect(
      screen.getByText(/Some ticked rows have no payee, date or amount/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add 1 transaction" }),
    ).toBeDisabled();

    // Unticking the red row is enough.
    fireEvent.click(screen.getByRole("checkbox", { name: /Select all/ }));
    expect(screen.queryByText(/Some ticked rows have no payee/)).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: /Select all/ }));

    // So is giving it a payee: the red mark and the note go away.
    const payee = screen.getByPlaceholderText("Payee");
    fireEvent.focus(payee);
    fireEvent.change(payee, { target: { value: "Tea House" } });
    fireEvent.click(
      await screen.findByRole("option", { name: 'Create "Tea House"' }),
    );
    await waitFor(() =>
      expect(screen.queryByText("No payee found")).toBeNull(),
    );
    expect(screen.queryByText(/Some ticked rows have no payee/)).toBeNull();
    expect(
      screen.getByRole("button", { name: "Add 1 transaction" }),
    ).toBeEnabled();
  });
});
