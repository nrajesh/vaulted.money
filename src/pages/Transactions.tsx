"use client";

import type { AppAction } from "@/utils/appActions";
import { ToastAction } from "@/components/ui/toast";
import { findBrokenTransfers } from "@/utils/brokenTransfers";
import { RepairTransfersDialog } from "@/components/transactions/RepairTransfersDialog";
import { describeAiError, findAiProviderError } from "@/utils/aiProviderError";

import { BatchScanDialog } from "@/components/attachments/BatchScanDialog";
import { StatementImportDialog } from "@/components/transactions/StatementImportDialog";
import React, { useState } from "react";
import { consentDestination, requestAiConsent } from "@/utils/aiConsent";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { recordChanges, recordOutcome } from "@/utils/changeHistory";
import { findTransferPairs } from "@/utils/transactionMaintenance";
import { viewChangesAction } from "@/components/ViewChangesAction";
import { useToast } from "@/components/ui/use-toast";
import TransactionTable from "@/components/transactions/TransactionTable";
import { TransactionDetailPane } from "@/components/transactions/TransactionDetailPane";
import {
  SPLIT_MIN_WIDTH,
  firstListedTransaction,
  pickTransactionLayout,
  readLayoutPreference,
  storeLayoutPreference,
  type TransactionLayoutPreference,
} from "@/components/transactions/transactionLayout";
import { useElementWidth } from "@/hooks/useElementWidth";
import { useCurrency } from "@/contexts/CurrencyContext";
import { computeRunningBalances } from "@/utils/runningBalance";
import { transactionCopyToEdit } from "@/utils/duplicateTransaction";
import { newestFirst } from "@/utils/transactionOrder";
import { cn } from "@/lib/utils";
import AddEditTransactionDialog from "@/components/dialogs/LazyAddEditTransactionDialog";
import CSVMappingDialog from "@/components/transactions/CSVMappingDialog";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useLedger } from "@/contexts/LedgerContext";
import { useDataProvider } from "@/context/DataProviderContext";
import { MissedPaymentsTray } from "@/components/transactions/MissedPaymentsTray";
import { PaymentInboxTray } from "@/components/transactions/PaymentInboxTray";
import { usePaymentInbox } from "@/hooks/usePaymentInbox";
import {
  accountForCard,
  draftFromPayment,
  rememberCardAccount,
  type WaitingPayment,
} from "@/utils/paymentInbox";
import { ReferenceChip } from "@/components/filters/ReferenceChip";
import { SearchFilterBar } from "@/components/filters/SearchFilterBar";
import { useTransactionFilters } from "@/hooks/transactions/useTransactionFilters";
// import { useDefaultAccountSelection } from "@/hooks/useDefaultAccountSelection";
import ConfirmationDialog from "@/components/dialogs/ConfirmationDialog";

import { slugify } from "@/lib/utils";
import {
  applyBudgetNavigation,
  hasBudgetTarget,
  type BudgetNavigationState,
} from "@/utils/budgetNavigation";
import { AddEditScheduledTransactionDialog } from "@/components/scheduled-transactions/AddEditScheduledTransactionDialog";
import { projectScheduledTransactions } from "@/utils/forecasting";
import {
  PAYMENT_DAYS,
  paymentOutlooks,
  upcomingEntries,
} from "@/utils/accountOutlook";
import { scheduleFromForm } from "@/utils/scheduleUtils";
import { transferOtherSide } from "@/utils/transferCounterparty";
import { addMonths, format } from "date-fns";
import { Transaction } from "@/data/finance-data";
import { ScheduledTransaction } from "@/types/dataProvider";
import { TransactionPageHeader } from "@/components/transactions/TransactionPageHeader";
import { useTransactionPageActions } from "@/hooks/transactions/useTransactionPageActions";
import { MissingCurrencyDialog } from "@/components/dialogs/MissingCurrencyDialog";
import TransferSuggestionsDialog from "@/components/transactions/TransferSuggestionsDialog";
import {
  useAutoCategorize,
  CategorizeResult,
  BulkCategorizeResult,
} from "@/hooks/useAutoCategorize";
import { useAIConfig } from "@/hooks/useAIConfig";
import { Link } from "react-router-dom";
import { isAiReady } from "@/utils/aiModels";
import { Button } from "@/components/ui/button";
import { DeleteSeriesDialog } from "@/components/dialogs/DeleteSeriesDialog";
import { formatDisplayDate } from "@/utils/dateFormat";
import { useTranslation } from "react-i18next";
import { withSafetyBackup } from "@/utils/safetyBackup";
import { useSafetyBackupWarning } from "@/hooks/useSafetyBackupWarning";

const isUncategorized = (t: { category?: string | null }) =>
  !t.category?.trim() || t.category.toLowerCase() === "uncategorized";

/** What a delete needs to know about an entry; projected ones are dates to come. */
interface DeletableEntry {
  id: string;
  transfer_id?: string;
  is_projected?: boolean;
  recurrence_id?: string;
  date?: string;
}

const Transactions = () => {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  //   const session = useSession();
  const {
    transactions: allTransactions,
    scheduledTransactions,
    isLoadingTransactions,
    isLoadingScheduledTransactions,
    deleteMultipleTransactions,
    deleteMultipleScheduledTransactions,
    addScheduledTransaction,
    updateScheduledTransaction,
    invalidateAllData,
    addTransaction,
    accounts,
    categories,
    subCategories,
    unlinkTransaction,
    linkTransactions,
    accountCurrencyMap,
    cleanUpDuplicates,
    updateTransaction,
    setOperationProgress,
    missedPayments,
    settleMissedPayments,
  } = useTransactions();
  const { activeLedger } = useLedger();
  const [isBatchScanOpen, setIsBatchScanOpen] = React.useState(false);
  const [isStatementOpen, setIsStatementOpen] = React.useState(false);
  const { autoCategorizeBulk, getHistoricalMapping } = useAutoCategorize();
  const { config } = useAIConfig();

  const {
    selectedAccounts,
    selectedCategories,
    selectedSubCategories,
    selectedVendors,
    dateRange,
    excludeTransfers,
    minAmount,
    maxAmount,
    searchTerm,
    limit,
    sortOrder,
    transactionType,
    setSelectedCategories,
    setSelectedSubCategories,
    setSelectedAccounts,
    setSelectedVendors,
    setDateRange,
    setSearchTerm,
    setRawSearchQuery,
    setMinAmount,
    setMaxAmount,
    setLimit,
    setTransactionType,
    handleResetFilters,
    startReference,
  } = useTransactionFilters();

  const location = useLocation();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (location.state && !("appAction" in (location.state as object))) {
      // A tapped budget opens its transactions (see budgetNavigation.ts). The
      // chip under the search box goes back to the filters from before.
      const target = location.state as BudgetNavigationState;
      if (hasBudgetTarget(target)) startReference();
      applyBudgetNavigation(target, {
        setSearchTerm,
        setRawSearchQuery,
        setMinAmount,
        setMaxAmount,
        setLimit,
        setTransactionType,
        setSelectedCategories,
        setSelectedSubCategories,
        setSelectedVendors,
        setSelectedAccounts,
        setDateRange,
      });

      window.history.replaceState({}, document.title);
    }
  }, [
    location.state,
    setSearchTerm,
    setRawSearchQuery,
    setMinAmount,
    setMaxAmount,
    setLimit,
    setTransactionType,
    setSelectedAccounts,
    setSelectedCategories,
    setSelectedSubCategories,
    setSelectedVendors,
    setDateRange,
    startReference,
  ]);

  const dataProvider = useDataProvider();
  const warnSafetyCopy = useSafetyBackupWarning();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isRepairOpen, setIsRepairOpen] = useState(false);
  const accountNames = React.useMemo(
    () => (accounts ?? []).map(({ name }) => name),
    [accounts],
  );
  // A repair for transfers older versions saved wrongly; most people have none.
  const hasBrokenTransfers = React.useMemo(
    () => findBrokenTransfers(allTransactions, accounts).length > 0,
    [allTransactions, accounts],
  );
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);

  const [isScheduledDialogOpen, setIsScheduledDialogOpen] = useState(false);
  const [scheduledTransactionToEdit, setScheduledTransactionToEdit] =
    useState<ScheduledTransaction | null>(null);
  const [selectedTransactionForSchedule, setSelectedTransactionForSchedule] =
    useState<ScheduledTransaction | null>(null);
  /** What the other side of the transfer being scheduled receives or sends. */
  const [scheduleReceived, setScheduleReceived] = useState<number>();

  const [isCleanupConfirmOpen, setIsCleanupConfirmOpen] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);

  const [isUnlinkConfirmOpen, setIsUnlinkConfirmOpen] = useState(false);
  const [unlinkTransferId, setUnlinkTransferId] = useState<string | null>(null);

  const [isBulkCategorizing, setIsBulkCategorizing] = useState(false);

  // Card payments noted by the iPhone shortcut while the app was closed.
  const paymentInbox = usePaymentInbox();
  const reviewing = React.useRef<WaitingPayment | null>(null);
  const reviewPayment = (payment: WaitingPayment) => {
    reviewing.current = payment;
    const account = accountForCard(
      activeLedger?.id ?? "",
      payment.card,
      accounts,
    );
    setEditingTransaction(
      draftFromPayment(
        payment,
        account,
        allTransactions,
      ) as unknown as Transaction,
    );
    setIsDialogOpen(true);
  };

  // A shortcut on the app icon, or Siri (see appActions.ts).
  const appAction = (location.state as { appAction?: AppAction } | null)
    ?.appAction;
  React.useEffect(() => {
    if (!appAction) return;
    if (appAction.type === "add-transaction") {
      const { amount, payee, account } = appAction.draft;
      const known = accounts.find(
        (a) => a.name.toLowerCase() === account?.toLowerCase(),
      );
      setEditingTransaction(
        (amount || payee || known
          ? {
              date: `${format(new Date(), "yyyy-MM-dd")}T12:00:00`,
              account: known?.name ?? "",
              vendor: payee ?? "",
              category: "",
              remarks: "",
              amount: -(amount ?? 0),
              singleSided: true,
            }
          : null) as Transaction | null,
      );
      setIsDialogOpen(true);
    } else if (appAction.type === "search") {
      handleResetFilters();
      // The box mounts with the page; open it on the next frame.
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLButtonElement>("[data-search-trigger]")
          ?.click(),
      );
    }
    navigate(location.pathname, { replace: true, state: null });
  }, [appAction, accounts, handleResetFilters, navigate, location.pathname]);

  const projectedTransactions = React.useMemo(() => {
    if (scheduledTransactions.length > 0) {
      const today = new Date();
      const start = new Date(today);
      start.setDate(today.getDate() + 1);

      let end: Date;
      if (dateRange?.to) {
        end = new Date(dateRange.to);
      } else {
        end = addMonths(today, 6);
      }

      return projectScheduledTransactions(scheduledTransactions, start, end);
    }
    return [];
  }, [scheduledTransactions, dateRange?.to]);

  const combinedTransactions = React.useMemo(
    () => [...allTransactions, ...projectedTransactions],
    [allTransactions, projectedTransactions],
  );

  // Every account's balance after each of its transactions. Built from the
  // whole ledger, never the filtered list, so a filter cannot change it.
  // Scheduled transactions get a projected balance.
  const runningBalances = React.useMemo(
    () =>
      computeRunningBalances(
        combinedTransactions,
        new Map(
          (accounts || []).map((account) => [
            account.name.trim().toLowerCase(),
            account.starting_balance ?? 0,
          ]),
        ),
      ),
    [combinedTransactions, accounts],
  );

  // Money still to go out: how soon, and whether the account has it. Also from
  // the whole ledger, for the same reason.
  const paymentWarnings = React.useMemo(() => {
    const now = new Date();
    return paymentOutlooks(
      accounts ?? [],
      upcomingEntries(
        allTransactions,
        scheduledTransactions,
        now,
        PAYMENT_DAYS,
      ),
      now,
    );
  }, [accounts, allTransactions, scheduledTransactions]);

  // "Show" on the added toast links to one entry (?id=), as a schedule's
  // calendar button does. It shows whatever the filters say.
  const [searchParams] = useSearchParams();
  const targetId = searchParams.get("id");
  const clearTargetId = React.useCallback(
    () => navigate("/transactions", { replace: true }),
    [navigate],
  );
  // Searching or filtering leaves the single entry. Accounts are left out:
  // the default account is selected by itself once accounts load.
  const filterSignature = JSON.stringify([
    searchTerm,
    selectedCategories,
    selectedSubCategories,
    selectedVendors,
    dateRange,
    excludeTransfers,
    minAmount,
    maxAmount,
    limit,
    transactionType,
  ]);
  const signatureRef = React.useRef(filterSignature);
  React.useEffect(() => {
    if (signatureRef.current === filterSignature) return;
    signatureRef.current = filterSignature;
    if (targetId) clearTargetId();
  }, [filterSignature, targetId, clearTargetId]);

  const filteredTransactions = React.useMemo(() => {
    if (targetId) {
      const target = combinedTransactions.find((row) => row.id === targetId);
      // A transfer is one entry to the user: show both of its sides.
      return combinedTransactions.filter(
        (row) =>
          row.id === targetId ||
          (!!target?.transfer_id && row.transfer_id === target.transfer_id),
      );
    }
    let result = combinedTransactions.filter((t) => {
      if (dateRange?.from) {
        const tDate = new Date(t.date);
        // The whole first day counts. The search box hands over dates at
        // noon, and a transaction entered today is stored at the start of the
        // day, so comparing with noon made "today" hide it.
        const startDate = new Date(dateRange.from);
        startDate.setHours(0, 0, 0, 0);
        if (tDate < startDate) return false;
        if (dateRange.to) {
          const endDate = new Date(dateRange.to);
          endDate.setHours(23, 59, 59, 999);
          if (tDate > endDate) return false;
        }
      }

      if (
        selectedAccounts.length > 0 &&
        !selectedAccounts.includes(slugify(t.account))
      )
        return false;
      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(slugify(t.category))
      )
        return false;
      if (
        selectedSubCategories.length > 0 &&
        !selectedSubCategories.includes(slugify(t.sub_category || ""))
      )
        return false;
      if (
        selectedVendors.length > 0 &&
        !selectedVendors.includes(slugify(t.vendor))
      )
        return false;

      if (excludeTransfers && (t.category === "Transfer" || !!t.transfer_id))
        return false;

      if (minAmount !== undefined && Math.abs(t.amount) < minAmount)
        return false;
      if (maxAmount !== undefined && Math.abs(t.amount) > maxAmount)
        return false;

      if (searchTerm) {
        const lower = searchTerm.toLowerCase();
        return (
          (t.remarks || "").toLowerCase().includes(lower) ||
          (t.vendor || "").toLowerCase().includes(lower) ||
          (t.category || "").toLowerCase().includes(lower) ||
          (t.sub_category || "").toLowerCase().includes(lower) ||
          t.amount.toString().includes(lower)
        );
      }

      if (transactionType === "expense") {
        if (t.amount > 0) return false;
      } else if (transactionType === "income") {
        if (t.amount < 0) return false;
      }

      return true;
    });

    if (sortOrder === "largest") {
      result.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    } else if (sortOrder === "smallest") {
      result.sort((a, b) => Math.abs(a.amount) - Math.abs(b.amount));
    } else {
      result.sort(newestFirst);
    }

    if (limit) {
      result = result.slice(0, limit);
    }

    return result;
  }, [
    combinedTransactions,
    selectedAccounts,
    selectedCategories,
    selectedSubCategories,
    selectedVendors,
    dateRange,
    excludeTransfers,
    minAmount,
    maxAmount,
    searchTerm,
    limit,
    sortOrder,
    transactionType,
    targetId,
  ]);

  /** Entries waiting for "only this, or the whole series?". */
  const [seriesChoice, setSeriesChoice] = React.useState<DeletableEntry[]>([]);

  const deleteEntries = React.useCallback(
    async (entries: DeletableEntry[]) => {
      // Real transactions are deleted. Projected transactions are 'skipped'.
      await deleteMultipleTransactions(entries);
      if (entries.some((entry) => entry.is_projected)) {
        toast({
          title: t("transactions.skippedUpcoming", {
            defaultValue:
              "Skipped. To remove the whole series, delete it under Scheduled transactions.",
          }),
        });
      }
    },
    [t, toast, deleteMultipleTransactions],
  );

  // Memoized handlers to prevent unnecessary re-renders of TransactionTable/TransactionRow
  const handleDeleteTransactionsWrapper = React.useCallback(
    async (items: DeletableEntry[]) => {
      const entries = items.map((item) => {
        // The list only passes ids; what decides is on the full entry.
        const full = filteredTransactions.find((t) => t.id === item.id);
        return full
          ? {
              ...item,
              ...full,
              transfer_id: full.transfer_id || undefined,
              recurrence_id: full.recurrence_id || undefined,
            }
          : item;
      });
      // Part of a running series: ask whether the series goes too.
      const repeats = entries.some((entry) =>
        scheduledTransactions.some(
          (schedule) =>
            schedule.id === entry.recurrence_id &&
            schedule.frequency !== "One-time",
        ),
      );
      if (repeats) setSeriesChoice(entries);
      else await deleteEntries(entries);
    },
    [filteredTransactions, scheduledTransactions, deleteEntries],
  );

  const deleteWithSeries = async (entries: DeletableEntry[]) => {
    const series = entries
      .map((entry) => entry.recurrence_id)
      .filter((id) => scheduledTransactions.some((s) => s.id === id));
    // A date still to come goes with its series; there is nothing to skip.
    const posted = entries.filter((entry) => !entry.is_projected);
    await deleteMultipleScheduledTransactions(
      [...new Set(series)] as string[],
      posted.map((entry) => entry.id),
    );
  };

  const handleScheduleTransactions = (
    selectedTransactions: Transaction[],
    clearSelection: () => void,
  ) => {
    if (selectedTransactions.length === 0) return;

    const transaction = selectedTransactions[0];

    if (selectedTransactions.length === 1 && transaction.recurrence_id) {
      const existingSchedule = scheduledTransactions.find(
        (s) => s.id === transaction.recurrence_id,
      );
      if (existingSchedule) {
        setScheduledTransactionToEdit(existingSchedule);
        setScheduleReceived(
          transferOtherSide(existingSchedule, scheduledTransactions)?.amount,
        );
        setSelectedTransactionForSchedule(null);
        setIsScheduledDialogOpen(true);
        clearSelection();
        return;
      } else {
        toast({
          variant: "warning",
          title: t("transactions.toasts.scheduleNotFound.title", {
            defaultValue: "Schedule not found",
          }),
          description: t("transactions.toasts.scheduleNotFound.description", {
            defaultValue: "The original schedule seems to have been deleted.",
          }),
        });
      }
    }

    setScheduledTransactionToEdit(null);
    const otherSide = transferOtherSide(transaction, allTransactions);
    setScheduleReceived(otherSide?.amount);
    setSelectedTransactionForSchedule({
      ...transaction,
      // A transfer's payee is its other account, whatever the bank called it.
      vendor: otherSide?.account ?? transaction.vendor,
      frequency: "Monthly",
      id: "",
      date: new Date().toISOString(),
    } as unknown as ScheduledTransaction);
    setIsScheduledDialogOpen(true);
    clearSelection();
  };

  const REQUIRED_HEADERS = [
    "Date",
    "Account",
    "Payee",
    "Category",
    "Subcategory",
    "Currency",
    "Amount",
    "Notes",
    "Frequency",
    "End Date",
    "Transfer ID",
    "Account Type",
    "Transfer Account",
    "Transfer Amount",
  ];

  const {
    handleExport,
    handleImportClick,
    handleFileChange,
    fileInputRef,
    mappingDialogState,
    setMappingDialogState,
    handleMappingConfirm,
    duplicateDialog,
    handleDetectTransfers,
    transferReview,
    setTransferReview,
    handleLinkSuggestedTransfers,
    missingCurrencyAccounts,
    resolveMissingCurrencies,
  } = useTransactionPageActions(filteredTransactions);

  const handleCleanupDuplicates = async () => {
    setIsCleaningUp(true);
    try {
      const count = await cleanUpDuplicates();
      if (count > 0) {
        toast({
          variant: "success",
          title: t("transactions.toasts.cleanupComplete.title", {
            defaultValue: "Cleanup complete",
          }),
          description: t("transactions.toasts.cleanupComplete.description", {
            count,
            defaultValue: "Removed {{count}} duplicate transactions.",
          }),
          action: viewChangesAction(
            t("changeHistory.view", { defaultValue: "View changes" }),
          ),
        });
        invalidateAllData();
      } else {
        toast({
          variant: "info",
          title: t("transactions.toasts.noDuplicates.title", {
            defaultValue: "No duplicates",
          }),
          description: t("transactions.toasts.noDuplicates.description", {
            defaultValue: "No duplicate transactions were found.",
          }),
        });
      }
    } catch (_error) {
      toast({
        variant: "destructive",
        title: t("transactions.toasts.cleanupFailed.title", {
          defaultValue: "Cleanup failed",
        }),
        description: t("transactions.toasts.cleanupFailed.description", {
          defaultValue: "An error occurred while removing duplicates.",
        }),
      });
    } finally {
      setIsCleaningUp(false);
      setIsCleanupConfirmOpen(false);
    }
  };

  // Retry must run against the data as it is by then, not as it was.
  const categorizeRef = React.useRef(async (): Promise<void> => {});

  const showCategorizeFailure = (error: unknown, historyCount = 0) => {
    const errorMessage =
      error instanceof Error ? error.message : "Bulk categorization failed";

    const errorStr = describeAiError(error, t) || String(errorMessage || "");

    const isApiKeyIssue =
      errorStr.toLowerCase().includes("unauthorized") ||
      errorStr.toLowerCase().includes("invalid") ||
      errorStr.toLowerCase().includes("401") ||
      errorStr.toLowerCase().includes("403") ||
      errorStr.toLowerCase().includes("key") ||
      errorStr.toLowerCase().includes("configured") ||
      errorStr.toLowerCase().includes("failed to fetch");

    const errorHint = findAiProviderError(error)
      ? ""
      : isApiKeyIssue
        ? t("transactions.toasts.categorizationFailed.apiKeyHint", {
            defaultValue:
              "Please check your API key or endpoint configuration.",
          })
        : t("transactions.toasts.categorizationFailed.genericHint", {
            defaultValue: "An unexpected error occurred during categorization.",
          });

    toast({
      variant: "destructive",
      title: t("transactions.toasts.categorizationFailed.title", {
        defaultValue: "Categorization failed",
      }),
      description: (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-sm">{errorStr}</span>
            {errorHint && (
              <span className="text-xs opacity-90 italic">{errorHint}</span>
            )}
            {historyCount > 0 && (
              <span className="text-xs">
                {t("transactions.toasts.categorizationFailed.historyApplied", {
                  count: historyCount,
                  defaultValue:
                    "Categorized {{count}} transactions from your history.",
                })}
              </span>
            )}
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="w-fit mt-1"
            onClick={() => void categorizeRef.current()}
          >
            {t("transactions.toasts.categorizationFailed.retry", {
              defaultValue: "Retry",
            })}
          </Button>
          {(isApiKeyIssue || errorStr.length > 0) && (
            <Button
              variant="secondary"
              size="sm"
              asChild
              className="w-fit mt-1"
            >
              <Link to="/settings">
                {t("transactions.toasts.aiNotConfigured.action", {
                  defaultValue: "Go to AI settings",
                })}
              </Link>
            </Button>
          )}
        </div>
      ),
    });
  };

  /** `linked` holds the legs just paired as transfers: they need no category. */
  // Retry in a failure message must not start a second run beside one going.
  const categorizing = React.useRef(false);
  const handleBulkCategorize = async (linked?: Set<string>) => {
    if (categorizing.current) return;
    categorizing.current = true;
    try {
      await runBulkCategorize(linked);
    } finally {
      categorizing.current = false;
    }
  };

  const runBulkCategorize = async (linked = new Set<string>()) => {
    let recorded = false;
    // Set once there is something to categorize, so the run can be recorded.
    let attempt: {
      ledgerId: string;
      action: "categorize";
      provider?: string;
    } | null = null;
    try {
      const uncategorizedItems = allTransactions.filter(
        (t) => !linked.has(t.id) && isUncategorized(t),
      );

      const allUniqueVendors = Array.from(
        new Set(
          uncategorizedItems.map((t) => t.vendor?.trim()).filter(Boolean),
        ),
      );

      if (allUniqueVendors.length === 0) {
        toast({
          variant: "info",
          title: t("transactions.toasts.nothingToCategorize.title", {
            defaultValue: "Nothing to categorize",
          }),
          description: t(
            "transactions.toasts.nothingToCategorize.description",
            {
              defaultValue: "No uncategorized payees found.",
            },
          ),
        });
        return;
      }

      // Check for config before starting progress modal
      if (!config.provider || !isAiReady(config.provider, config.apiKey)) {
        toast({
          variant: "warning",
          title: t("transactions.toasts.aiNotConfigured.title", {
            defaultValue: "AI not configured",
          }),
          description: (
            <div className="flex flex-col gap-2">
              <span>
                {t("transactions.toasts.aiNotConfigured.description", {
                  defaultValue: "Please configure your AI provider and API key",
                })}
              </span>
              <Button
                variant="secondary"
                size="sm"
                asChild
                className="w-fit mt-1"
              >
                <Link to="/settings">
                  {t("transactions.toasts.aiNotConfigured.action", {
                    defaultValue: "Go to AI settings",
                  })}
                </Link>
              </Button>
            </div>
          ),
        });
        return;
      }

      if (activeLedger) {
        attempt = {
          ledgerId: activeLedger.id,
          action: "categorize",
          provider: config.provider.name,
        };
      }

      const localMappings: Record<string, CategorizeResult> = {};
      const unknownVendors: string[] = [];

      const sortedHistory = allTransactions
        .filter((t) => !linked.has(t.id))
        .sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        );

      for (const vendor of allUniqueVendors) {
        if (!vendor) continue;
        const cached = getHistoricalMapping(vendor, sortedHistory);
        if (cached) {
          localMappings[vendor] = cached;
        } else {
          unknownVendors.push(vendor);
        }
      }

      let aiMappings: BulkCategorizeResult = {};
      let aiError: unknown = null;

      if (unknownVendors.length > 0) {
        // Ask before the progress dialog opens, so the question isn't hidden.
        if (!(await requestAiConsent(config.provider, unknownVendors.length))) {
          if (attempt) {
            await recordOutcome(dataProvider, attempt, "cancelled");
          }
          return;
        }
        setIsBulkCategorizing(true);
        // Say exactly what leaves the device on every run, not only the
        // first time: how many payee names, and to whom.
        setOperationProgress({
          title: "Auto-Categorizing",
          description: t("aiConsent.sendingSummary", {
            count: unknownVendors.length,
            provider: consentDestination(config.provider),
            defaultValue:
              "Sending {{count}} payee names to {{provider}}. Amounts, dates and notes stay on this device.",
          }),
          stage: "Calling AI",
          progress: 50,
          totalStages: 100,
        });

        try {
          aiMappings = await autoCategorizeBulk(
            unknownVendors,
            categories,
            subCategories,
          );
        } catch (e) {
          if (Object.keys(localMappings).length === 0) {
            throw e;
          }
          // History matches are still applied; the failure is reported after.
          aiError = e;
        }
      } else {
        setIsBulkCategorizing(true);
        setOperationProgress({
          title: "Auto-Categorizing locally",
          description: `Matched ${allUniqueVendors.length} vendors from your history!`,
          stage: "Applying updates",
          progress: 90,
          totalStages: 100,
        });
      }

      const combinedMappings = { ...localMappings, ...aiMappings };
      // Say how many payees were copied and how many the AI was asked about.
      const sourcesSummary = t("categorizeSources.summary", {
        copied: Object.keys(localMappings).length,
        asked: unknownVendors.length,
        defaultValue:
          "Payees copied from your history: {{copied}}. Sent to AI: {{asked}}.",
      });
      const updates: typeof uncategorizedItems = [];
      const sources: Record<string, "history" | "ai"> = {};

      for (const t of uncategorizedItems) {
        if (!t.vendor) continue;
        const vendorKey = Object.keys(combinedMappings).find(
          (k) => k.toLowerCase() === t.vendor.toLowerCase(),
        );
        const suggestion = vendorKey ? combinedMappings[vendorKey] : null;

        if (suggestion && suggestion.categoryName) {
          sources[t.id] = vendorKey! in localMappings ? "history" : "ai";
          updates.push({
            ...t,
            category: suggestion.categoryName,
            sub_category: suggestion.subCategoryName || t.sub_category,
          });
        }
      }

      const answered = new Set(
        Object.entries(combinedMappings)
          .filter(([, m]) => m?.categoryName)
          .map(([name]) => name.toLowerCase()),
      );
      const unanswered = unknownVendors.filter(
        (v): v is string => !!v && !answered.has(v.toLowerCase()),
      );
      const aiMessage = aiError instanceof Error ? aiError.message : undefined;

      if (updates.length > 0) {
        let runId: string | null = null;
        // Safety copy only now, after the AI answered and before anything
        // is written, so a cancelled or failed AI call makes no copy.
        const { backedUp } = await withSafetyBackup(
          dataProvider,
          { reason: "ai_categorize" },
          async (safetyBackupId) => {
            const write = async () => {
              for (let i = 0; i < updates.length; i++) {
                await updateTransaction(updates[i]);
              }
            };
            if (!attempt) return write();
            // From here the run records its own failure.
            recorded = true;
            ({ runId } = await recordChanges(
              dataProvider,
              {
                ...attempt,
                safetyBackupId,
                sources,
                unanswered,
                kinds: ["changed"],
                // Editing one leg of a transfer also updates the other.
                ids: allTransactions
                  .filter((row) =>
                    updates.some(
                      (u) =>
                        u.id === row.id ||
                        (!!u.transfer_id && u.transfer_id === row.transfer_id),
                    ),
                  )
                  .map((row) => row.id),
              },
              write,
            ));
          },
        );
        warnSafetyCopy(backedUp);
        invalidateAllData();
        if (aiError) {
          showCategorizeFailure(aiError, updates.length);
          return;
        }
        toast({
          title: t("transactions.toasts.bulkCategorization.title", {
            defaultValue: "Bulk categorization",
          }),
          description: `${t(
            "transactions.toasts.bulkCategorization.description",
            {
              count: updates.length,
              defaultValue: "Categorized {{count}} transactions successfully.",
            },
          )} ${sourcesSummary}`,
          action: viewChangesAction(
            t("changeHistory.view", { defaultValue: "View changes" }),
            runId,
          ),
        });
      } else if (aiError) {
        if (attempt) {
          await recordOutcome(dataProvider, attempt, "failed", aiMessage);
        }
        showCategorizeFailure(aiError);
      } else {
        if (attempt) {
          await recordOutcome(
            dataProvider,
            { ...attempt, unanswered },
            "no_changes",
          );
        }
        toast({
          variant: "info",
          title: t("transactions.toasts.noChanges.title", {
            defaultValue: "No changes",
          }),
          description: t("transactions.toasts.noChanges.description", {
            defaultValue:
              "The AI could not confidently categorize any items or no valid mappings were returned.",
          }),
        });
      }
    } catch (e) {
      console.error("Bulk categorization error:", e);
      if (attempt && !recorded) {
        await recordOutcome(
          dataProvider,
          attempt,
          "failed",
          e instanceof Error ? e.message : String(e),
        );
      }
      showCategorizeFailure(e);
    } finally {
      setOperationProgress(null);
      setIsBulkCategorizing(false);
    }
  };
  React.useEffect(() => {
    categorizeRef.current = () => handleBulkCategorize();
  });

  /** Likely transfers waiting to be confirmed before categorizing. */
  const [transfersFirst, setTransfersFirst] = React.useState<
    [Transaction, Transaction][]
  >([]);

  const startCategorize = () => {
    // Only pairs that categorizing would touch; the rest is Detect Transfers.
    const pairs = findTransferPairs(allTransactions).filter((pair) =>
      pair.some(isUncategorized),
    );
    if (pairs.length > 0) setTransfersFirst(pairs);
    else void handleBulkCategorize();
  };

  const handleUnlinkTransaction = React.useCallback((transferId: string) => {
    setUnlinkTransferId(transferId);
    setIsUnlinkConfirmOpen(true);
  }, []);

  const confirmUnlinkTransaction = async () => {
    if (unlinkTransferId) {
      await unlinkTransaction(unlinkTransferId);
      toast({
        title: t("transactions.toasts.unlinked.title", {
          defaultValue: "Transactions unlinked",
        }),
        description: t("transactions.toasts.unlinked.description", {
          defaultValue: "The transfer link has been removed.",
        }),
      });
      setUnlinkTransferId(null);
    }
  };

  const handleLinkTransactions = React.useCallback(
    async (id1: string, id2: string) => {
      await linkTransactions(id1, id2);
      toast({
        title: t("transactions.toasts.linked.title", {
          defaultValue: "Transactions linked",
        }),
        description: t("transactions.toasts.linked.description", {
          defaultValue: "The transactions have been paired as a transfer.",
        }),
      });
    },
    [linkTransactions, toast, t],
  );

  // Two-panel layout: on screens with room for two phone-width columns
  // (an unfolded iPhone Duo, a tablet, a narrow window) the card list sits
  // beside a details panel for the selected transaction.
  const { selectedCurrency } = useCurrency();
  const [tableShellRef, tableShellWidth] = useElementWidth<HTMLDivElement>();
  const [layoutPreference, setLayoutPreference] =
    useState<TransactionLayoutPreference>(readLayoutPreference);
  const layout = pickTransactionLayout(tableShellWidth, layoutPreference);
  const [detailId, setDetailId] = useState<string | null>(null);

  // The selected transaction, or the list's first card so the panel is never
  // empty and always matches a visible row. Cleared if filtered away.
  const detailTransaction = React.useMemo(() => {
    if (layout !== "split") return null;
    const chosen = detailId
      ? filteredTransactions.find((item) => item.id === detailId)
      : undefined;
    if (chosen) return chosen;
    return firstListedTransaction(filteredTransactions);
  }, [layout, detailId, filteredTransactions]);

  const currencyFor = React.useCallback(
    (transaction: { account: string; currency?: string | null }) =>
      accountCurrencyMap?.get(transaction.account) ||
      transaction.currency ||
      selectedCurrency,
    [accountCurrencyMap, selectedCurrency],
  );

  const chooseLayout = React.useCallback((value: "split" | "table") => {
    setLayoutPreference(value);
    storeLayoutPreference(value);
  }, []);

  const handleCardClick = React.useCallback(
    (transaction: Transaction) => setDetailId(transaction.id),
    [],
  );

  const handleRowDoubleClick = React.useCallback(
    (transaction: Transaction) => {
      setEditingTransaction(transaction);
      setIsDialogOpen(true);
    },
    [setEditingTransaction, setIsDialogOpen],
  );

  // Duplicate opens the add window filled in, dated today.
  const handleMove = React.useCallback(
    async (rows: Transaction[], day: string) => {
      for (const row of rows) await updateTransaction({ ...row, date: day });
      toast({
        title: t("transactionsTable.moved", { defaultValue: "Date changed" }),
        action: (
          <ToastAction
            altText={t("transactionsTable.undoMove", { defaultValue: "Undo" })}
            onClick={async () => {
              for (const row of rows) await updateTransaction(row);
            }}
          >
            {t("transactionsTable.undoMove", { defaultValue: "Undo" })}
          </ToastAction>
        ),
      });
    },
    [updateTransaction, toast, t],
  );

  const handleCopyToToday = React.useCallback(
    async (rows: Transaction[]) => {
      for (const row of rows) {
        await addTransaction(transactionCopyToEdit(row, combinedTransactions));
      }
      toast({
        title: t("transactionsTable.copied", {
          defaultValue: "Copied to today",
        }),
      });
    },
    [addTransaction, combinedTransactions, toast, t],
  );

  // Today's entry replaces that future date, so it is not recorded twice.
  const handleMakeHappen = React.useCallback(
    async (rows: Transaction[]) => {
      for (const row of rows) {
        const entry = {
          ...transactionCopyToEdit(row, combinedTransactions),
          recurrence_id: row.recurrence_id,
          is_scheduled_origin: true,
        };
        await addTransaction(entry);
      }
      await deleteMultipleTransactions(
        rows.map((row) => ({
          ...row,
          transfer_id: row.transfer_id ?? undefined,
          recurrence_id: row.recurrence_id ?? undefined,
        })),
      );
    },
    [addTransaction, deleteMultipleTransactions, combinedTransactions],
  );

  const handleShowOnly = React.useCallback(
    (field: "vendor" | "category" | "account", name: string) => {
      // The filters hold slugs, as the filter pickers do.
      const value = slugify(name);
      if (field === "vendor") setSelectedVendors([value]);
      else if (field === "account") setSelectedAccounts([value]);
      else {
        setSelectedCategories([value]);
        setSelectedSubCategories([]);
      }
    },
    [
      setSelectedVendors,
      setSelectedAccounts,
      setSelectedCategories,
      setSelectedSubCategories,
    ],
  );

  const handleDuplicate = React.useCallback(
    (transaction: Transaction) => {
      // No id: the window adds it as a new transaction.
      setEditingTransaction(
        transactionCopyToEdit(transaction, allTransactions) as Transaction,
      );
      setIsDialogOpen(true);
    },
    [allTransactions, setEditingTransaction, setIsDialogOpen],
  );

  // The List and details / Table switch shares the filter row with Reset
  // (it used to sit alone on a row of its own, 52px tall). It shows only when
  // the page is wide enough for the split, as before.
  const layoutToggle =
    tableShellWidth >= SPLIT_MIN_WIDTH ? (
      <div
        role="group"
        aria-label={t("transactionsTable.layout.label", {
          defaultValue: "Layout",
        })}
        className="flex flex-wrap justify-end gap-1"
      >
        {(["split", "table"] as const).map((option) => (
          <Button
            key={option}
            size="sm"
            variant={layout === option ? "secondary" : "ghost"}
            aria-pressed={layout === option}
            onClick={() => chooseLayout(option)}
          >
            {option === "split"
              ? t("transactionsTable.layout.split", {
                  defaultValue: "List and details",
                })
              : t("transactionsTable.layout.table", {
                  defaultValue: "Table",
                })}
          </Button>
        ))}
      </div>
    ) : null;

  return (
    <div className="page-container">
      <div className="app-page-header flex flex-col gap-6">
        <div>
          <TransactionPageHeader
            onImportClick={handleImportClick}
            onScanBills={() => setIsBatchScanOpen(true)}
            onImportStatement={() => setIsStatementOpen(true)}
            onExportClick={handleExport}
            onDetectTransfers={handleDetectTransfers}
            onCheckTransfers={
              hasBrokenTransfers ? () => setIsRepairOpen(true) : undefined
            }
            onAddTransaction={() => {
              setEditingTransaction(null);
              setIsDialogOpen(true);
            }}
            onCleanUpDuplicates={() => setIsCleanupConfirmOpen(true)}
            onBulkCategorize={startCategorize}
            onShowHistory={() => navigate("/change-history")}
            isBulkCategorizeEnabled={!isBulkCategorizing}
            fileInputRef={fileInputRef}
            onFileChange={handleFileChange}
          />
        </div>

        <div>
          <SearchFilterBar trailing={layoutToggle} showsOneEntry={!!targetId} />
          <MissedPaymentsTray
            payments={missedPayments}
            accountNames={accountNames}
            onAnswer={settleMissedPayments}
          />
          <PaymentInboxTray
            payments={paymentInbox.payments}
            onReview={reviewPayment}
            onDiscard={paymentInbox.remove}
            onSplit={paymentInbox.split}
          />
          {targetId && <ReferenceChip onClear={clearTargetId} />}
        </div>
      </div>

      <div
        ref={tableShellRef}
        className={cn(
          "app-table-shell",
          // The shell clips its corners; in the split it must not, or the
          // details panel cannot stay in view while the list scrolls.
          layout === "split" && "overflow-visible",
        )}
      >
        <div
          className={cn(
            layout === "split" && "grid grid-cols-2 items-start gap-4",
          )}
        >
          <TransactionTable
            transactions={filteredTransactions}
            allData={combinedTransactions}
            // Upcoming scheduled payments sort to the top of the list, so wait for
            // them too: drawn first without them, every row jumped down.
            loading={isLoadingTransactions || isLoadingScheduledTransactions}
            onRefresh={invalidateAllData}
            onDeleteTransactions={handleDeleteTransactionsWrapper}
            onAddTransaction={addTransaction}
            onDuplicate={handleDuplicate}
            onMove={handleMove}
            onCopyToToday={handleCopyToToday}
            onMakeHappen={handleMakeHappen}
            onShowOnly={handleShowOnly}
            onScheduleTransactions={handleScheduleTransactions}
            onUnlinkTransaction={handleUnlinkTransaction}
            onLinkTransactions={handleLinkTransactions}
            onRowDoubleClick={handleRowDoubleClick}
            accountCurrencyMap={accountCurrencyMap}
            balances={runningBalances}
            outlooks={paymentWarnings}
            view={layout === "table" ? "responsive" : "cards"}
            activeTransactionId={
              layout === "split" ? (detailTransaction?.id ?? null) : null
            }
            onCardClick={layout === "split" ? handleCardClick : undefined}
          />
          {layout === "split" && (
            <TransactionDetailPane
              className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto"
              transaction={detailTransaction}
              allTransactions={combinedTransactions}
              currencyFor={currencyFor}
              onEdit={(transaction) => {
                setEditingTransaction(transaction);
                setIsDialogOpen(true);
              }}
              onDuplicate={handleDuplicate}
              onDelete={(transaction) => {
                setDetailId(null);
                handleDeleteTransactionsWrapper([
                  {
                    id: transaction.id,
                    transfer_id: transaction.transfer_id || undefined,
                  },
                ]);
              }}
            />
          )}
        </div>
      </div>

      <RepairTransfersDialog
        isOpen={isRepairOpen}
        onOpenChange={setIsRepairOpen}
      />

      <StatementImportDialog
        open={isStatementOpen}
        onOpenChange={setIsStatementOpen}
      />
      <BatchScanDialog
        open={isBatchScanOpen}
        onOpenChange={setIsBatchScanOpen}
      />
      <AddEditTransactionDialog
        isOpen={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) reviewing.current = null;
        }}
        onSuccess={(accountName) => {
          const payment = reviewing.current;
          if (payment) {
            reviewing.current = null;
            rememberCardAccount(
              activeLedger?.id ?? "",
              payment.card,
              accountName ?? "",
            );
            void paymentInbox.remove(payment.id);
          }
          if (accountName && selectedAccounts.length > 0) {
            const slugifiedAccount = slugify(accountName);
            if (!selectedAccounts.includes(slugifiedAccount)) {
              setSelectedAccounts((prev) => {
                if (prev.includes(slugifiedAccount)) return prev;
                return [...prev, slugifiedAccount];
              });
              toast({
                title: t("transactions.toasts.filterUpdated.title", {
                  defaultValue: "Filter updated",
                }),
                description: t(
                  "transactions.toasts.filterUpdated.description",
                  {
                    accountName,
                    defaultValue:
                      'Added "{{accountName}}" to your view so you can see the new transaction.',
                  },
                ),
              });
            }
          }
          // Invalidate data AFTER updating filters to avoid race condition with default account selection
          invalidateAllData();
        }}
        transactionToEdit={editingTransaction}
      />

      <DeleteSeriesDialog
        isOpen={seriesChoice.length > 0}
        onClose={() => setSeriesChoice([])}
        upcoming={seriesChoice.every((entry) => entry.is_projected)}
        count={seriesChoice.length}
        date={formatDisplayDate(
          seriesChoice[0]?.date ?? new Date(),
          i18n.language,
        )}
        onOnlyThis={() => void deleteEntries(seriesChoice)}
        onSeries={() => void deleteWithSeries(seriesChoice)}
      />

      <AddEditScheduledTransactionDialog
        isOpen={isScheduledDialogOpen}
        onOpenChange={setIsScheduledDialogOpen}
        transaction={
          scheduledTransactionToEdit || selectedTransactionForSchedule
        }
        savedReceived={scheduleReceived}
        onSubmit={async (values) => {
          try {
            const isEdit = !!scheduledTransactionToEdit?.id;
            // The context's own add and update: they keep both sides of a
            // transfer, where the data provider writes just the one row.
            const payload = {
              ...scheduleFromForm(values, accounts, scheduledTransactionToEdit),
              user_id: activeLedger?.id || "local-user",
            };

            if (isEdit) {
              await updateScheduledTransaction({
                ...scheduledTransactionToEdit,
                ...payload,
              });
              toast({
                title: t("transactions.toasts.scheduleUpdated.title", {
                  defaultValue: "Schedule updated",
                }),
                description: t(
                  "transactions.toasts.scheduleUpdated.description",
                  {
                    defaultValue: "The recurring transaction has been updated.",
                  },
                ),
              });
            } else {
              await addScheduledTransaction(payload);
              toast({
                title: t("transactions.toasts.scheduleCreated.title", {
                  defaultValue: "Schedule created",
                }),
                description: t(
                  "transactions.toasts.scheduleCreated.description",
                  {
                    defaultValue:
                      "A new recurring transaction has been scheduled.",
                  },
                ),
              });
            }
            setIsScheduledDialogOpen(false);
          } catch (e) {
            console.error(e);
            toast({
              variant: "destructive",
              title: t("transactions.toasts.scheduleSaveError.title", {
                defaultValue: "Error",
              }),
              description: t(
                "transactions.toasts.scheduleSaveError.description",
                {
                  defaultValue: "Failed to save schedule.",
                },
              ),
            });
          }
        }}
        isSubmitting={false}
      />

      {mappingDialogState.isOpen && (
        <CSVMappingDialog
          isOpen={true}
          onClose={() =>
            setMappingDialogState((prev) => ({ ...prev, isOpen: false }))
          }
          file={mappingDialogState.file}
          requiredHeaders={REQUIRED_HEADERS}
          onConfirm={handleMappingConfirm}
        />
      )}

      {duplicateDialog}

      <TransferSuggestionsDialog
        isOpen={transferReview.isOpen}
        onOpenChange={(isOpen) =>
          setTransferReview((previous) => ({ ...previous, isOpen }))
        }
        pairs={transferReview.pairs}
        onLink={handleLinkSuggestedTransfers}
      />
      <TransferSuggestionsDialog
        isOpen={transfersFirst.length > 0}
        onOpenChange={(isOpen) => !isOpen && setTransfersFirst([])}
        pairs={transfersFirst}
        onLink={async (selected, options) => {
          await handleLinkSuggestedTransfers(selected, options);
          void handleBulkCategorize(new Set(selected.flat().map((t) => t.id)));
        }}
        onSkip={() => void handleBulkCategorize()}
      />
      <MissingCurrencyDialog
        isOpen={missingCurrencyAccounts.length > 0}
        onOpenChange={(open) => {
          if (!open) {
            // If user closes dialog without confirming, we should probably abort import or let them cancel
            // But the hook resets state on finish/error.
            // We don't have a direct cancel method exposed yet, but closing dialog essentially pauses it indefinitely unless we clear state.
            // We should probably just do nothing or reload page.
            // Ideally we add a cancelImport to the hook but for now let's just let it stay or close.
            // Actually the dialog has a cancel button which should clear the state.
          }
        }}
        accounts={missingCurrencyAccounts}
        onConfirm={resolveMissingCurrencies}
        onCancel={() => window.location.reload()} // Simple way to abort for now or we can expose a reset function
      />

      <ConfirmationDialog
        isOpen={isCleanupConfirmOpen}
        onOpenChange={setIsCleanupConfirmOpen}
        onConfirm={handleCleanupDuplicates}
        title={t("transactions.confirmations.removeDuplicatesTitle", {
          defaultValue: "Remove Duplicate Transactions?",
        })}
        description={t(
          "transactions.confirmations.removeDuplicatesDescription",
          {
            defaultValue:
              "This scans for transactions with identical recurrence IDs on the same date and removes duplicates. This action cannot be undone.",
          },
        )}
        confirmText={
          isCleaningUp
            ? t("transactions.confirmations.cleaning", {
                defaultValue: "Cleaning...",
              })
            : t("transactions.confirmations.removeDuplicatesAction", {
                defaultValue: "Remove duplicates",
              })
        }
      />

      <ConfirmationDialog
        isOpen={isUnlinkConfirmOpen}
        onOpenChange={setIsUnlinkConfirmOpen}
        onConfirm={confirmUnlinkTransaction}
        title={t("transactions.confirmations.unlinkTitle", {
          defaultValue: "Unlink Transactions?",
        })}
        description={t("transactions.confirmations.unlinkDescription", {
          defaultValue:
            "Are you sure you want to break the link between these transactions? They will no longer be treated as a transfer pair.",
        })}
        confirmText={t("transactions.confirmations.unlinkAction", {
          defaultValue: "Unlink",
        })}
      />
    </div>
  );
};

export default Transactions;
