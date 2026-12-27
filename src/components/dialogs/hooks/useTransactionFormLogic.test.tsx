import { renderHook, act, waitFor } from "@testing-library/react";
import { useTransactionFormLogic } from "./useTransactionFormLogic";
import { vi, describe, it, expect, beforeEach } from "vitest";

// Mocks
const mockConvertBetweenCurrencies = vi.fn((amount, from, to) => {
  if (from === "USD" && to === "EUR") return amount * 0.9;
  return amount;
});

const mockAccountCurrencyMap = new Map([
  ["Account 1", "USD"],
  ["Account 2", "EUR"],
]);
const mockAccounts = [
  { id: "1", name: "Account 1" },
  { id: "2", name: "Account 2" },
];

const mockTransactions: Record<string, unknown>[] = [];
vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    accountCurrencyMap: mockAccountCurrencyMap,
    accounts: mockAccounts,
    transactions: mockTransactions,
  }),
}));

const mockCurrencySymbols = { USD: "$", EUR: "€" };
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    currencySymbols: mockCurrencySymbols,
    convertBetweenCurrencies: mockConvertBetweenCurrencies,
    selectedCurrency: "USD",
  }),
}));

const mockActiveLedger = { id: "ledger-1" };
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({
    activeLedger: mockActiveLedger,
  }),
}));

const mockGetAccountCurrency = vi.fn().mockResolvedValue("USD");
const mockDataProvider = {
  getAccountCurrency: mockGetAccountCurrency,
};
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => mockDataProvider,
}));

describe("useTransactionFormLogic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTransactions.length = 0;
  });

  describe("a payee's usual category", () => {
    const history = (vendor: string, category: string, date: string) => ({
      id: `${vendor}-${date}`,
      vendor,
      category,
      sub_category: category === "Food" ? "Groceries" : "",
      date,
      amount: -5,
    });

    it("fills in from the newest earlier transaction, with no AI involved", async () => {
      mockTransactions.push(
        history("Corner Cafe", "Treats", "2026-01-01"),
        history("Corner Cafe", "Food", "2026-03-01"),
      );
      const { result } = renderHook(() =>
        useTransactionFormLogic({ isOpen: true }),
      );

      act(() => result.current.form.setValue("vendor", "Corner Cafe"));

      await waitFor(() =>
        expect(result.current.form.getValues("category")).toBe("Food"),
      );
      expect(result.current.form.getValues("sub_category")).toBe("Groceries");
    });

    it("replaces its own fill-in when the payee changes, and clears it for a payee with no history", async () => {
      mockTransactions.push(
        history("Corner Cafe", "Food", "2026-03-01"),
        history("Gym", "Health", "2026-02-01"),
      );
      const { result } = renderHook(() =>
        useTransactionFormLogic({ isOpen: true }),
      );

      act(() => result.current.form.setValue("vendor", "Corner Cafe"));
      await waitFor(() =>
        expect(result.current.form.getValues("category")).toBe("Food"),
      );

      act(() => result.current.form.setValue("vendor", "Gym"));
      await waitFor(() =>
        expect(result.current.form.getValues("category")).toBe("Health"),
      );
      expect(result.current.form.getValues("sub_category")).toBe("");

      act(() => result.current.form.setValue("vendor", "Newcomer"));
      await waitFor(() =>
        expect(result.current.form.getValues("category")).toBe(""),
      );
    });

    it("never replaces a category the user picked after the fill-in", async () => {
      mockTransactions.push(
        history("Corner Cafe", "Food", "2026-03-01"),
        history("Gym", "Health", "2026-02-01"),
      );
      const { result } = renderHook(() =>
        useTransactionFormLogic({ isOpen: true }),
      );

      act(() => result.current.form.setValue("vendor", "Corner Cafe"));
      await waitFor(() =>
        expect(result.current.form.getValues("category")).toBe("Food"),
      );
      act(() => result.current.form.setValue("category", "Treats"));
      act(() => result.current.form.setValue("vendor", "Gym"));

      await waitFor(() =>
        expect(result.current.form.getValues("vendor")).toBe("Gym"),
      );
      expect(result.current.form.getValues("category")).toBe("Treats");
    });

    it("leaves a category the user already chose", async () => {
      mockTransactions.push(history("Corner Cafe", "Food", "2026-03-01"));
      const { result } = renderHook(() =>
        useTransactionFormLogic({ isOpen: true }),
      );

      act(() => result.current.form.setValue("category", "Fun"));
      act(() => result.current.form.setValue("vendor", "Corner Cafe"));

      await waitFor(() =>
        expect(result.current.form.getValues("vendor")).toBe("Corner Cafe"),
      );
      expect(result.current.form.getValues("category")).toBe("Fun");
    });

    it("does nothing for a payee with no history, or on a saved transaction's own payee", async () => {
      mockTransactions.push(history("Corner Cafe", "Food", "2026-03-01"));
      // Defined once: a new object on every render would reset the form again.
      const transactionToEdit = {
        account: "Account 1",
        vendor: "Corner Cafe",
        category: "",
        amount: -5,
      };
      const { result } = renderHook(() =>
        useTransactionFormLogic({ isOpen: true, transactionToEdit }),
      );

      act(() => result.current.form.setValue("vendor", "Newcomer"));
      await waitFor(() =>
        expect(result.current.form.getValues("vendor")).toBe("Newcomer"),
      );
      expect(result.current.form.getValues("category")).toBe("");

      // Back to the saved payee: still no overwrite while editing.
      act(() => result.current.form.setValue("vendor", "Corner Cafe"));
      await waitFor(() =>
        expect(result.current.form.getValues("vendor")).toBe("Corner Cafe"),
      );
      expect(result.current.form.getValues("category")).toBe("");
    });
  });

  it("should initialize with default values when no transactionToEdit is provided", () => {
    const { result } = renderHook(() =>
      useTransactionFormLogic({ isOpen: true }),
    );

    expect(result.current.form.getValues("account")).toBe("");
    expect(result.current.form.getValues("amount")).toBe(0);
    expect(result.current.transactionType).toBe("expense");
    expect(result.current.accountCurrencySymbol).toBe("$"); // Default USD symbol
  });

  it("should initialize with transaction values when transactionToEdit is provided", () => {
    const transactionToEdit = {
      date: "2023-10-01",
      account: "Account 1",
      vendor: "Vendor A",
      category: "Food",
      amount: -50,
      remarks: "Lunch",
    };

    const { result } = renderHook(() =>
      useTransactionFormLogic({
        transactionToEdit,
        isOpen: true,
      }),
    );

    expect(result.current.form.getValues("account")).toBe("Account 1");
    expect(result.current.form.getValues("amount")).toBe(50); // Absolute value
    expect(result.current.transactionType).toBe("expense");
  });

  it("should set transaction type to income if amount is positive", () => {
    const transactionToEdit = {
      amount: 100, // Positive
    };

    const { result } = renderHook(() =>
      useTransactionFormLogic({
        transactionToEdit,
        isOpen: true,
      }),
    );

    expect(result.current.transactionType).toBe("income");
  });

  it("switches the tab to match the sign when another transaction is opened", async () => {
    const debit = { amount: -50 };
    const credit = { amount: 100 };
    const { result, rerender } = renderHook(
      ({ edit }: { edit: { amount: number } }) =>
        useTransactionFormLogic({ transactionToEdit: edit, isOpen: true }),
      { initialProps: { edit: debit } },
    );
    expect(result.current.transactionType).toBe("expense");

    rerender({ edit: credit });
    await waitFor(() => expect(result.current.transactionType).toBe("income"));

    rerender({ edit: debit });
    await waitFor(() => expect(result.current.transactionType).toBe("expense"));
  });

  it("should update account currency symbol when account changes", async () => {
    const { result } = renderHook(() =>
      useTransactionFormLogic({ isOpen: true }),
    );

    act(() => {
      result.current.form.setValue("account", "Account 2");
    });

    await waitFor(() => {
      expect(result.current.accountCurrencySymbol).toBe("€");
    });
  });

  it("is a transfer only when Transfer is chosen", async () => {
    const { result } = renderHook(() =>
      useTransactionFormLogic({ isOpen: true }),
    );

    act(() => {
      result.current.setTransactionType("transfer");
      result.current.form.setValue("vendor", "Account 2");
    });

    await waitFor(() => {
      expect(result.current.isTransfer).toBe(true);
    });
  });

  it("should auto-set category to Transfer when isTransfer is true", async () => {
    const { result } = renderHook(() =>
      useTransactionFormLogic({ isOpen: true }),
    );

    act(() => {
      result.current.setTransactionType("transfer");
      result.current.form.setValue("vendor", "Account 2");
    });

    await waitFor(() => {
      expect(result.current.form.getValues("category")).toBe("Transfer");
    });
  });

  it("should calculate receiving amount for transfers with different currencies", async () => {
    const { result } = renderHook(() =>
      useTransactionFormLogic({ isOpen: true }),
    );

    act(() => {
      result.current.setTransactionType("transfer");
      result.current.form.setValue("account", "Account 1"); // USD
      result.current.form.setValue("vendor", "Account 2"); // EUR
      result.current.form.setValue("amount", 100);
    });

    await waitFor(() => {
      expect(result.current.autoCalculatedReceivingAmount).toBe(90); // 100 * 0.9
      expect(result.current.form.getValues("receivingAmount")).toBe(90);
    });
  });

  it("keeps the saved category of a transfer until the payee changes", async () => {
    const transactionToEdit = {
      account: "Account 1",
      vendor: "Account 2",
      category: "Loans",
      amount: -50,
    };
    const { result } = renderHook(() =>
      useTransactionFormLogic({ transactionToEdit, isOpen: true }),
    );
    await waitFor(() => expect(result.current.isTransfer).toBe(true));
    expect(result.current.form.getValues("category")).toBe("Loans");
    expect(result.current.isCategoryLocked).toBe(false);

    act(() => result.current.form.setValue("vendor", "Account 1"));
    await waitFor(() =>
      expect(result.current.form.getValues("category")).toBe("Transfer"),
    );
    expect(result.current.isCategoryLocked).toBe(true);

    act(() => result.current.form.setValue("vendor", "Account 2"));
    await waitFor(() =>
      expect(result.current.form.getValues("category")).toBe("Loans"),
    );
  });

  it("treats the payee inferred for a linked transfer as unchanged", async () => {
    // A transfer linked by hand: no payee text, the other leg is in Account 2.
    mockTransactions.push({
      id: "other",
      account: "Account 2",
      transfer_id: "link-1",
      amount: 45,
    });
    const transactionToEdit = {
      id: "mine",
      transfer_id: "link-1",
      account: "Account 1",
      vendor: "",
      category: "Loans",
      amount: -50,
    };
    const { result } = renderHook(() =>
      useTransactionFormLogic({ transactionToEdit, isOpen: true }),
    );
    await waitFor(() => expect(result.current.isTransfer).toBe(true));
    expect(result.current.form.getValues("vendor")).toBe("Account 2");
    // The inferred payee is the baseline: not an edit, so the saved category
    // stays and the dialog does not re-sync the other leg's amount.
    expect(result.current.baselineVendor).toBe("Account 2");
    expect(result.current.form.getValues("category")).toBe("Loans");
    expect(result.current.isCategoryLocked).toBe(false);
  });
});
