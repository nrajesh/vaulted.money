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
import { Pencil } from "lucide-react";

import { filterAccounts } from "@/utils/searchFilters";

const AccountsPage = () => {
  const { t } = useTranslation();
  const { accounts, isLoadingAccounts, invalidateAllData } = useTransactions();
  const { formatCurrency } = useCurrency();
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

  // Account types are stored in English; show them in the app language.
  const typeLabel = (type: string) => {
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

  // Sort accounts by type for grouping
  const sortedAccounts = React.useMemo(() => {
    return [...accounts].sort((a, b) => {
      const typeA = a.type || "Other";
      const typeB = b.type || "Other";
      if (typeA < typeB) return -1;
      if (typeA > typeB) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [accounts]);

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
        uniformRows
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
        }
        groupBy="type"
        groupLabel={typeLabel}
        disablePagination={true}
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
