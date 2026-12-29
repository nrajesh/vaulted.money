import type { AppAction } from "@/utils/appActions";
import { useLocation, useNavigate } from "react-router-dom";
import * as React from "react";
import { FeatureHint } from "@/components/help/FeatureHint";
import { useTranslation } from "react-i18next";
import { useTransactions } from "@/contexts/TransactionsContext";
import { usePayeeManagement } from "@/hooks/usePayeeManagement";
import { useCurrency } from "@/contexts/CurrencyContext";
import AddEditPayeeDialog, {
  Payee,
} from "@/components/dialogs/AddEditPayeeDialog";
import { ColumnDefinition } from "@/components/management/EntityCardGrid";
import EntityManagementPage from "@/components/management/EntityManagementPage";
import AccountDeduplicationDialog from "@/components/management/AccountDeduplicationDialog";
import AccountBalanceReconciliationDialog from "@/components/management/AccountBalanceReconciliationDialog";
import AccountCsvMappingDialog from "@/components/management/AccountCsvMappingDialog";
import AccountBulkEditDialog from "@/components/management/AccountBulkEditDialog";
import { Button } from "@/components/ui/button";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FileText,
  Lock,
  LockOpen,
  Pencil,
} from "lucide-react";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import {
  CLOSED_GROUP,
  accountGroup,
  compareAccounts,
  draggedOrder,
  movedOrder,
} from "@/utils/accountOrder";
import {
  ACCOUNT_DAYS,
  accountOutlooks,
  upcomingEntries,
} from "@/utils/accountOutlook";
import { accountStatus } from "@/components/management/accountStatus";
import type { AccountBulkChange } from "@/types/dataProvider";

import { StatementImportDialog } from "@/components/transactions/StatementImportDialog";
import { filterAccounts } from "@/utils/searchFilters";
import { showError, showSuccess } from "@/utils/toast";

const AccountsPage = () => {
  const { t, i18n } = useTranslation();
  const {
    accounts,
    transactions,
    scheduledTransactions,
    isLoadingAccounts,
    invalidateAllData,
  } = useTransactions();
  const { formatCurrency, convertBetweenCurrencies, selectedCurrency } =
    useCurrency();
  const dataProvider = useDataProvider();
  const { activeLedger } = useLedger();
  const {
    pendingAccountCsv,
    cancelAccountCsv,
    confirmAccountCsv,
    ...managementProps
  } = usePayeeManagement(true);
  const [isBulkEditOpen, setIsBulkEditOpen] = React.useState(false);
  const selectedAccounts = React.useMemo(
    () =>
      accounts.filter((account) =>
        managementProps.selectedRows.includes(account.id),
      ),
    [accounts, managementProps.selectedRows],
  );
  const editSelectedLabel = t("accountBulkEdit.editSelected", {
    defaultValue: "Edit selected",
  });

  const closedLabel = t("accountLimits.closed", { defaultValue: "Closed" });
  // Account types are stored in English; show them in the app language.
  const typeLabel = (type: string) => {
    if (type === CLOSED_GROUP) return closedLabel;
    const keys: Record<string, [string, string]> = {
      Checking: ["checking", "Checking"],
      Savings: ["savings", "Savings"],
      "Credit Card": ["creditCard", "Credit Card"],
      Investment: ["investment", "Investment"],
      Other: ["other", "Other"],
    };
    const known = keys[type];
    return known
      ? t(`management.accountTypes.${known[0]}`, { defaultValue: known[1] })
      : type;
  };

  const [showHidden, setShowHidden] = React.useState(
    () => localStorage.getItem("accounts_show_hidden") === "1",
  );
  const toggleShowHidden = () =>
    setShowHidden((shown) => {
      localStorage.setItem("accounts_show_hidden", shown ? "0" : "1");
      return !shown;
    });
  const hiddenCount = accounts.filter((account) => account.hidden).length;
  const isShown = React.useCallback(
    (account: Payee) => showHidden || !account.hidden,
    [showHidden],
  );
  // By type, then the person's own order.
  const sortedAccounts = React.useMemo(
    () => accounts.filter(isShown).sort(compareAccounts),
    [accounts, isShown],
  );
  // From the whole ledger, so a search or a hidden account changes nothing.
  const outlooks = React.useMemo(() => {
    const now = new Date();
    return accountOutlooks(
      accounts,
      upcomingEntries(
        transactions ?? [],
        scheduledTransactions ?? [],
        now,
        ACCOUNT_DAYS,
      ),
      now,
    );
  }, [accounts, transactions, scheduledTransactions]);
  const listedBalance = sortedAccounts.reduce(
    (sum, account) =>
      sum +
      convertBetweenCurrencies(
        account.running_balance || 0,
        account.currency || selectedCurrency,
        selectedCurrency,
      ),
    0,
  );

  // Changes go to the vendor id, as the page's other actions do.
  const save = async (changes: AccountBulkChange[]) => {
    if (!activeLedger) return;
    await dataProvider.updateManyAccountDetails(activeLedger.id, changes);
    await invalidateAllData();
  };
  // Hiding from the selection bar, or from the menu of a selected card, is for
  // everything selected: the menu used to hide only the card it opened on.
  const setHidden = async (ids: string[], hidden: boolean) => {
    try {
      await save(ids.map((vendorId) => ({ vendorId, changes: { hidden } })));
      if (selectedAccounts.some(({ id }) => ids.includes(id)))
        managementProps.handleSelectAll(false, []);
      if (ids.length > 1)
        showSuccess(
          hidden
            ? t("accountBulkEdit.hiddenDone", {
                count: ids.length,
                defaultValue: "{{count}} accounts hidden.",
              })
            : t("accountBulkEdit.shownDone", {
                count: ids.length,
                defaultValue: "{{count}} accounts shown.",
              }),
        );
    } catch (error) {
      showError(
        t("accountBulkEdit.failed", {
          message: (error as Error).message,
          defaultValue: "Could not update the accounts: {{message}}",
        }),
      );
    }
  };
  const setClosed = async (account: Payee) => {
    try {
      await save([
        { vendorId: account.id, changes: { closed: !account.closed } },
      ]);
    } catch (error) {
      showError(
        t("accountBulkEdit.failed", {
          message: (error as Error).message,
          defaultValue: "Could not update the accounts: {{message}}",
        }),
      );
    }
  };
  /** Something still visible is selected, so the one button hides. */
  const willHide = selectedAccounts.some((account) => !account.hidden);
  const hideSelectedLabel = willHide
    ? t("accountBulkEdit.hideSelected", { defaultValue: "Hide selected" })
    : t("accountBulkEdit.showSelected", { defaultValue: "Show selected" });
  const hideAction = (account: Payee) => {
    const many =
      selectedAccounts.length > 1 && selectedAccounts.includes(account);
    const hide = many ? willHide : !account.hidden;
    const count = selectedAccounts.length;
    return {
      id: "hide",
      label: many
        ? hide
          ? t("accountBulkEdit.hideMany", {
              count,
              defaultValue: "Hide {{count}} accounts",
            })
          : t("accountBulkEdit.showMany", {
              count,
              defaultValue: "Show {{count}} accounts",
            })
        : hide
          ? t("accounts.hide", { defaultValue: "Hide account" })
          : t("accounts.show", { defaultValue: "Show account" }),
      icon: hide ? EyeOff : Eye,
      onSelect: () =>
        void setHidden(
          many ? selectedAccounts.map(({ id }) => id) : [account.id],
          hide,
        ),
    };
  };
  const saveOrder = (ids: string[] | null) => {
    if (!ids) return;
    void save(
      ids.map((vendorId, index) => ({
        vendorId,
        changes: { sort_order: index },
      })),
    );
  };
  const move = (account: Payee, step: -1 | 1) =>
    saveOrder(movedOrder(accounts, account.id, step, isShown));
  // Undefined while closed; "" opens without an account chosen.
  const [statementAccount, setStatementAccount] = React.useState<string>();
  const statementLabel = t("statementImport.title", {
    defaultValue: "Import bank statement",
  });
  const cardActions = (account: Payee) => [
    {
      id: "import-statement",
      label: statementLabel,
      icon: FileText,
      onSelect: () => setStatementAccount(account.name),
    },
    ...([-1, 1] as const)
      .filter((step) => movedOrder(accounts, account.id, step, isShown))
      .map((step) => ({
        id: step < 0 ? "move-up" : "move-down",
        label:
          step < 0
            ? t("accounts.moveUp", { defaultValue: "Move up" })
            : t("accounts.moveDown", { defaultValue: "Move down" }),
        icon: step < 0 ? ArrowUp : ArrowDown,
        onSelect: () => move(account, step),
      })),
    hideAction(account),
    {
      id: "close",
      label: account.closed
        ? t("accountLimits.reopen", { defaultValue: "Reopen account" })
        : t("accountLimits.close", { defaultValue: "Close account" }),
      icon: account.closed ? LockOpen : Lock,
      onSelect: () => void setClosed(account),
    },
  ];

  // "Add account" from the app icon's shortcuts (see appActions.ts).
  const location = useLocation();
  const navigate = useNavigate();
  const wantsNewAccount =
    (location.state as { appAction?: AppAction } | null)?.appAction?.type ===
    "add-account";
  const { handleAddClick } = managementProps;
  React.useEffect(() => {
    if (!wantsNewAccount) return;
    handleAddClick();
    navigate(location.pathname, { replace: true, state: null });
  }, [wantsNewAccount, handleAddClick, navigate, location.pathname]);

  const columns: ColumnDefinition<Payee>[] = [
    {
      header: t("management.columns.accountName", {
        defaultValue: "Account name",
      }),
      accessor: "name",
      cellRenderer: (item) => (
        <button
          type="button"
          onClick={() => managementProps.handlePayeeNameClick(item.name)}
          className="border-0 bg-transparent p-0 text-left cursor-pointer font-medium hover:text-primary hover:underline text-slate-700 dark:text-slate-200"
        >
          {item.name}
        </button>
      ),
    },
    {
      header: t("management.columns.type", { defaultValue: "Type" }),
      accessor: (item) => typeLabel(item.type || "Checking"),
    }, // Default for legacy data; the group heading already says the type
    {
      header: t("management.columns.currency", { defaultValue: "Currency" }),
      accessor: "currency",
      card: "meta",
    },
    {
      header: t("management.columns.startingBalance", {
        defaultValue: "Starting balance",
      }),
      accessor: (item) =>
        formatCurrency(item.starting_balance || 0, item.currency || undefined),
    },
    {
      header: t("management.columns.runningBalance", {
        defaultValue: "Running balance",
      }),
      accessor: (item) =>
        formatCurrency(item.running_balance || 0, item.currency || undefined),
      card: "primary",
    },
    {
      header: t("management.columns.remarks", { defaultValue: "Remarks" }),
      accessor: "remarks",
    },
    {
      header: t("management.columns.transactions", {
        defaultValue: "Transactions",
      }),
      accessor: (item) => item.totalTransactions || 0,
      card: "meta",
      unit: true,
      cellRenderer: (item) => (
        <button
          type="button"
          className="border-0 bg-transparent p-0 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:text-primary hover:underline"
          onClick={() => managementProps.handlePayeeNameClick(item.name)}
        >
          {item.totalTransactions || 0}
        </button>
      ),
    },
  ];

  return (
    <div>
      <EntityManagementPage<Payee>
        title={t("management.entities.account.title", {
          defaultValue: "Accounts",
        })}
        subtitle={t("pages.accounts.subtitle", {
          defaultValue: "Your bank accounts, cards and cash.",
        })}
        titleHint={<FeatureHint id="reconcile" />}
        entityName={t("management.entities.account.singular", {
          defaultValue: "Account",
        })}
        entityNamePlural={t("management.entities.account.plural", {
          defaultValue: "accounts",
        })}
        data={sortedAccounts}
        cardActions={cardActions}
        pageActions={[
          {
            id: "import-statement",
            icon: FileText,
            label: statementLabel,
            description: t("statementImport.menuAbout", {
              defaultValue: "Add the transactions in a statement PDF",
            }),
            onSelect: () => setStatementAccount(""),
          },
        ]}
        status={(account) =>
          accountStatus(
            outlooks.get(account.id),
            !!account.closed,
            t,
            (amount) => formatCurrency(amount, account.currency || undefined),
            i18n.language,
          )
        }
        badge={(account) => (
          <>
            {account.closed && (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                {closedLabel}
              </span>
            )}
            {account.hidden && (
              <span
                className="relative z-10 shrink-0 text-muted-foreground"
                title={t("accounts.hidden", { defaultValue: "Hidden" })}
              >
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">
                  {t("accounts.hidden", { defaultValue: "Hidden" })}
                </span>
              </span>
            )}
          </>
        )}
        aboveList={
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-sm text-muted-foreground">
              {hiddenCount > 0 && !showHidden
                ? t("accounts.visibleBalance", {
                    defaultValue: "Visible balance",
                  })
                : t("accounts.totalBalance", {
                    defaultValue: "Total balance",
                  })}{" "}
              <span className="font-semibold tabular-nums text-foreground">
                {formatCurrency(listedBalance, selectedCurrency)}
              </span>
              {hiddenCount > 0 &&
                ` · ${t("accounts.hiddenCount", {
                  count: hiddenCount,
                  defaultValue: "{{count}} hidden",
                })}`}
            </p>
            {hiddenCount > 0 && (
              <Button variant="outline" size="sm" onClick={toggleShowHidden}>
                {showHidden
                  ? t("accounts.hideHidden", {
                      defaultValue: "Leave hidden out",
                    })
                  : t("accounts.showHidden", { defaultValue: "Show hidden" })}
              </Button>
            )}
          </div>
        }
        uniformRows
        onReorder={(id, targetId) =>
          saveOrder(draggedOrder(accounts, id, targetId))
        }
        isLoading={isLoadingAccounts}
        columns={columns}
        AddEditDialogComponent={(props) => (
          <AddEditPayeeDialog
            {...props}
            onSuccess={invalidateAllData}
            isAccountOnly={true}
          />
        )}
        // Pass all management props explicitly
        {...managementProps}
        selectedEntity={managementProps.selectedPayee}
        customFilter={(data, term) => filterAccounts(data, term) as Payee[]}
        searchPlaceholder={t("management.search.accounts", {
          defaultValue:
            "Search by name, currency, e.g. 'negative', '> 1000'...",
        })}
        DeduplicationDialogComponent={AccountDeduplicationDialog}
        BalanceReconciliationDialogComponent={
          AccountBalanceReconciliationDialog
        }
        selectionActions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void setHidden(
                  selectedAccounts.map(({ id }) => id),
                  willHide,
                )
              }
              disabled={selectedAccounts.length === 0}
              className="touch-target h-10 w-10 p-0 sm:h-9 sm:w-auto sm:px-3"
              title={hideSelectedLabel}
              aria-label={hideSelectedLabel}
            >
              {willHide ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline sm:ml-1">
                {willHide
                  ? t("accountBulkEdit.hideShort", { defaultValue: "Hide" })
                  : t("accountBulkEdit.showShort", { defaultValue: "Show" })}
              </span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsBulkEditOpen(true)}
              disabled={selectedAccounts.length === 0}
              className="touch-target h-10 w-10 p-0 sm:h-9 sm:w-auto sm:px-3"
              title={editSelectedLabel}
            >
              <Pencil className="h-4 w-4" />
              <span className="sr-only">{editSelectedLabel}</span>
              <span className="hidden sm:inline sm:ml-1">
                {t("accountBulkEdit.edit", { defaultValue: "Edit" })}
              </span>
            </Button>
          </>
        }
        groupBy={accountGroup}
        groupLabel={typeLabel}
        disablePagination={true}
      />
      <StatementImportDialog
        open={statementAccount !== undefined}
        onOpenChange={(open) => !open && setStatementAccount(undefined)}
        initialAccount={statementAccount}
      />
      <AccountBulkEditDialog
        isOpen={isBulkEditOpen}
        onClose={() => setIsBulkEditOpen(false)}
        accounts={selectedAccounts}
        onSaved={async () => {
          managementProps.handleSelectAll(false, []);
          await invalidateAllData();
        }}
      />
      <AccountCsvMappingDialog
        pending={pendingAccountCsv}
        onCancel={cancelAccountCsv}
        onConfirm={confirmAccountCsv}
      />
    </div>
  );
};

export default AccountsPage;
