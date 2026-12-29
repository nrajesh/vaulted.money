import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, format } from "date-fns";
import { MemoryRouter } from "react-router-dom";
import type { Payee } from "@/components/dialogs/AddEditPayeeDialog";
import AccountsPage from "@/pages/Accounts";
import { formatDisplayDate } from "@/utils/dateFormat";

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
let scheduled: object[] = [];
let selectedRows: string[] = [];
const clearSelection = vi.fn();

vi.mock("@/contexts/TransactionsContext", () => ({
  useTransactions: () => ({
    accounts,
    transactions: [],
    scheduledTransactions: scheduled,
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
    status: (a: Payee) => { tone: string | null; lines: React.ReactNode };
    aboveList: React.ReactNode;
    selectionActions: React.ReactNode;
    cardActions: (a: Payee) => { label: string; onSelect: () => void }[];
  }) => (
    <div>
      {props.aboveList}
      {props.selectionActions}
      {props.data.map((a) => (
        <div
          key={a.id}
          data-testid="account"
          data-tone={props.status(a).tone ?? ""}
        >
          {a.name}
          {props.status(a).lines}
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
    scheduled = [];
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

  it("closes an account, and opens it again", async () => {
    accounts = [account("A"), account("Old", { closed: true })];
    show();
    // A closed account goes last and is never coloured by its balance.
    expect(names()).toEqual(["A", "Old"]);
    expect(screen.getAllByTestId("account")[1].dataset.tone).toBe("closed");
    fireEvent.click(screen.getByRole("button", { name: "Close account A" }));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("l1", [
        { vendorId: "A", changes: { closed: true } },
      ]),
    );
    fireEvent.click(screen.getByRole("button", { name: "Reopen account Old" }));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("l1", [
        { vendorId: "Old", changes: { closed: false } },
      ]),
    );
  });

  it("names the next payment and warns when it takes the account under its limit", () => {
    const inTwoDays = format(addDays(new Date(), 2), "yyyy-MM-dd");
    scheduled = [
      {
        id: "s1",
        date: `${inTwoDays}T12:00:00`,
        frequency: "Monthly",
        account: "A",
        vendor: "Rent",
        category: "Home",
        amount: -80,
        currency: "EUR",
      },
    ];
    accounts = [account("A", { min_balance: 50 }), account("B")];
    show();
    const [a, b] = screen.getAllByTestId("account");
    expect(a).toHaveTextContent(/Rent\s*in 2 days · €80/);
    // The payment's own day, west of Greenwich too.
    const day = formatDisplayDate(`${inTwoDays}T12:00:00`, "en");
    expect(a).toHaveTextContent(
      `Drops to €20 on ${day}, under your limit of €50`,
    );
    expect(a.dataset.tone).toBe("red");
    expect(b).toHaveTextContent("Nothing due this week");
    expect(b.dataset.tone).toBe("");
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
