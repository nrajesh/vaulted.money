import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountBulkEditDialog from "./AccountBulkEditDialog";
import { accountBulkChange, rowFromAccount } from "@/utils/accountBulkEdit";
import type { Payee } from "@/components/dialogs/AddEditPayeeDialog";

const updateManyAccountDetails = vi.fn().mockResolvedValue(undefined);

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({ updateManyAccountDetails }),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "ledger-1", currency: "EUR" } }),
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    availableCurrencies: [{ code: "EUR" }, { code: "USD" }, { code: "INR" }],
  }),
}));
vi.mock("@/utils/toast", () => ({ showError: vi.fn(), showSuccess: vi.fn() }));

const account = (overrides: Partial<Payee>): Payee => ({
  id: "v1",
  name: "ABN Checking",
  is_account: true,
  created_at: "",
  account_id: "a1",
  currency: "EUR",
  starting_balance: 3.7,
  remarks: null,
  running_balance: null,
  type: "Checking",
  ...overrides,
});

const accounts = [
  account({}),
  account({ id: "v2", name: "ABN Amro CC", starting_balance: -111 }),
];

const renderDialog = (onSaved = vi.fn(), onClose = vi.fn()) =>
  render(
    <AccountBulkEditDialog
      isOpen
      onClose={onClose}
      accounts={accounts}
      onSaved={onSaved}
    />,
  );

describe("accountBulkChange", () => {
  it("returns only what changed", () => {
    const row = {
      type: "Checking" as const,
      currency: "EUR",
      startingBalance: "3.7",
      creditLimit: "",
      hidden: false,
      closed: false,
      minBalance: "",
    };
    expect(accountBulkChange(accounts[0], row)).toEqual({});
    expect(
      accountBulkChange(accounts[0], { ...row, startingBalance: "3697.61" }),
    ).toEqual({ starting_balance: 3697.61 });
  });

  it("saves a credit limit only for credit cards, and refuses bad numbers", () => {
    const row = {
      type: "Credit Card" as const,
      currency: "EUR",
      startingBalance: "3.7",
      creditLimit: "3750",
      hidden: false,
      closed: false,
      minBalance: "",
    };
    expect(accountBulkChange(accounts[0], row)).toEqual({
      type: "Credit Card",
      credit_limit: 3750,
    });
    expect(accountBulkChange(accounts[0], { ...row, type: "Savings" })).toEqual(
      { type: "Savings" },
    );
    expect(accountBulkChange(accounts[0], { ...row, creditLimit: "-5" })).toBe(
      "invalid",
    );
    expect(
      accountBulkChange(accounts[0], { ...row, startingBalance: "" }),
    ).toBe("invalid");
  });

  it("closes an account and sets or clears its limit", () => {
    const row = rowFromAccount(accounts[0]);
    expect(
      accountBulkChange(accounts[0], {
        ...row,
        closed: true,
        minBalance: "250",
      }),
    ).toEqual({ closed: true, min_balance: 250 });
    const limited = account({ closed: true, min_balance: 250 });
    const change = accountBulkChange(limited, {
      ...rowFromAccount(limited),
      minBalance: "",
    });
    // Present but empty: that is what clears a stored limit.
    expect(change).toHaveProperty("min_balance", undefined);
    expect(accountBulkChange(accounts[0], { ...row, minBalance: "1e" })).toBe(
      "invalid",
    );
  });
});

describe("AccountBulkEditDialog", () => {
  beforeAll(() => {
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => {};
  });
  beforeEach(() => vi.clearAllMocks());

  it("sets a type for all, a card limit and a balance, and saves them together", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    renderDialog(onSaved);

    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();

    await user.click(
      screen.getByRole("combobox", { name: "Account type for all accounts" }),
    );
    await user.click(screen.getByRole("option", { name: "Savings" }));

    // Each row now says Savings; make the card a credit card.
    expect(
      screen.getByRole("combobox", { name: "Account type for ABN Checking" }),
    ).toHaveTextContent("Savings");
    await user.click(
      screen.getByRole("combobox", { name: "Account type for ABN Amro CC" }),
    );
    await user.click(screen.getByRole("option", { name: "Credit card" }));
    expect(screen.getAllByLabelText(/^Credit limit for/)).toHaveLength(1);
    await user.type(
      screen.getByLabelText("Credit limit for ABN Amro CC"),
      "3750",
    );

    const balance = screen.getByLabelText("Starting balance for ABN Checking");
    await user.clear(balance);
    await user.type(balance, "3697.61");

    expect(screen.getByText("2 accounts changed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(updateManyAccountDetails).toHaveBeenCalledWith("ledger-1", [
      {
        vendorId: "v1",
        changes: { type: "Savings", starting_balance: 3697.61 },
      },
      {
        vendorId: "v2",
        changes: { type: "Credit Card", credit_limit: 3750 },
      },
    ]);
  });

  it("hides all of them, except one that is kept", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.click(
      screen.getByRole("combobox", { name: "Visibility for all accounts" }),
    );
    await user.click(screen.getByRole("option", { name: "Hidden" }));
    const kept = screen.getByRole("switch", { name: "Hidden for ABN Amro CC" });
    expect(kept).toBeChecked();
    await user.click(kept);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(updateManyAccountDetails).toHaveBeenCalledWith("ledger-1", [
        { vendorId: "v1", changes: { hidden: true } },
      ]),
    );
  });

  it("will not clear a limit because the new one cannot be read", async () => {
    const user = userEvent.setup();
    render(
      <AccountBulkEditDialog
        isOpen
        onClose={vi.fn()}
        accounts={[account({ min_balance: 250 })]}
        onSaved={vi.fn()}
      />,
    );
    const limit = screen.getByLabelText(/^Warn .* for ABN Checking$/i);
    await user.clear(limit);
    await user.type(limit, "12.50.5");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(updateManyAccountDetails).not.toHaveBeenCalled();
    await user.clear(limit);
    await user.type(limit, "300");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(updateManyAccountDetails).toHaveBeenCalledWith("ledger-1", [
        { vendorId: "v1", changes: { min_balance: 300 } },
      ]),
    );
  });

  it("will not save an empty balance", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.clear(
      screen.getByLabelText("Starting balance for ABN Checking"),
    );
    expect(screen.getByText("Enter a number.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });
});
