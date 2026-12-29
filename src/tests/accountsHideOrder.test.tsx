import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { Payee } from "@/components/dialogs/AddEditPayeeDialog";
import AccountsPage from "@/pages/Accounts";

const update = vi.fn().mockResolvedValue(undefined);
const account = (id: string, over: Partial<Payee> = {}) =>
  ({
    id,
    name: id,
    is_account: true,
    currency: "EUR",
    running_balance: 100,
    starting_balance: 0,
    type: "Checking",
    ...over,
  }) as Payee;
let accounts: Payee[] = [];
let selectedRows: string[] = [];
const clearSelection = vi.fn();

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    accounts,
    isLoadingAccounts: false,
    invalidateAllData: vi.fn(),
  }),
}));
vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    selectedCurrency: "EUR",
    formatCurrency: (n: number) => `€${n}`,
    convertBetweenCurrencies: (n: number) => n,
  }),
}));
vi.mock("@/contexts/LedgerContext", () => ({
  useLedger: () => ({ activeLedger: { id: "l1" } }),
}));
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({ updateManyAccountDetails: update }),
}));
vi.mock("@/hooks/usePayeeManagement", () => ({
  usePayeeManagement: () => ({
    selectedRows,
    handleSelectAll: clearSelection,
    searchTerm: "",
    currentPage: 1,
    itemsPerPage: 10,
  }),
}));
vi.mock("@/components/help/FeatureHint", () => ({ FeatureHint: () => null }));
vi.mock("@/components/management/EntityManagementPage", () => ({
  default: (props: {
    data: Payee[];
    aboveList: React.ReactNode;
    selectionActions: React.ReactNode;
    cardActions: (a: Payee) => { label: string; onSelect: () => void }[];
  }) => (
    <div>
      {props.aboveList}
      {props.selectionActions}
      {props.data.map((a) => (
        <div key={a.id} data-testid="account">
          {a.name}
          {props.cardActions(a).map((action) => (
            <button key={action.label} onClick={action.onSelect}>
              {`${action.label} ${a.name}`}
            </button>
          ))}
        </div>
      ))}
    </div>
  ),
}));
vi.mock("@/components/transactions/StatementImportDialog", () => ({
  StatementImportDialog: (props: { open: boolean; initialAccount?: string }) =>
    props.open ? <p>Statement for {props.initialAccount}</p> : null,
}));
vi.mock("@/components/management/AccountBulkEditDialog", () => ({
  default: () => null,
}));
vi.mock("@/components/management/AccountCsvMappingDialog", () => ({
  default: () => null,
}));

const names = () =>
  screen
    .getAllByTestId("account")
    .map((card) => card.firstChild?.textContent ?? "");
const show = () =>
  render(
    <MemoryRouter>
      <AccountsPage />
    </MemoryRouter>,
  );

describe("hiding and ordering accounts", () => {
  beforeEach(() => {
    localStorage.clear();
    update.mockClear();
    clearSelection.mockClear();
    selectedRows = [];
    accounts = [account("A"), account("B"), account("Old", { hidden: true })];
  });

  it("leaves hidden accounts out of the list and the balance until asked", () => {
    show();
    expect(names()).toEqual(["A", "B"]);
    expect(screen.getByText("Visible balance", { exact: false })).toBeTruthy();
    expect(screen.getByText("€200")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show hidden" }));
    expect(names()).toEqual(["A", "B", "Old"]);
    expect(screen.getByText("€300")).toBeTruthy();
  });

  it("hides an account", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Hide account B" }));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("l1", [
        { vendorId: "B", changes: { hidden: true } },
      ]),
    );
  });

  const bothHidden = [
    { vendorId: "A", changes: { hidden: true } },
    { vendorId: "B", changes: { hidden: true } },
  ];

  it("hides every selected account from the selection bar", async () => {
    selectedRows = ["A", "B"];
    show();
    fireEvent.click(screen.getByRole("button", { name: "Hide selected" }));
    await waitFor(() => expect(update).toHaveBeenCalledWith("l1", bothHidden));
    await waitFor(() => expect(clearSelection).toHaveBeenCalled());
  });

  it("hides every selected account from the menu of one of them", async () => {
    selectedRows = ["A", "B"];
    show();
    fireEvent.click(screen.getByRole("button", { name: "Hide 2 accounts B" }));
    await waitFor(() => expect(update).toHaveBeenCalledWith("l1", bothHidden));
  });

  it("shows selected accounts again when all of them are hidden", async () => {
    localStorage.setItem("accounts_show_hidden", "1");
    accounts = [account("A", { hidden: true }), account("B", { hidden: true })];
    selectedRows = ["A", "B"];
    show();
    fireEvent.click(screen.getByRole("button", { name: "Show selected" }));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("l1", [
        { vendorId: "A", changes: { hidden: false } },
        { vendorId: "B", changes: { hidden: false } },
      ]),
    );
  });

  it("imports a statement into the chosen account", () => {
    show();
    fireEvent.click(
      screen.getByRole("button", { name: "Import bank statement B" }),
    );
    expect(screen.getByText("Statement for B")).toBeTruthy();
  });

  it("moves an account up", async () => {
    show();
    expect(screen.queryByRole("button", { name: "Move up A" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Move up B" }));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("l1", [
        { vendorId: "B", changes: { sort_order: 0 } },
        { vendorId: "A", changes: { sort_order: 1 } },
        { vendorId: "Old", changes: { sort_order: 2 } },
      ]),
    );
  });
});
