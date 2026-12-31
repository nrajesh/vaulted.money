import { compareForPicking } from "@/utils/accountOrder";
import { startRule } from "@/utils/repeatRule";
import {
  missedPayments as findMissedPayments,
  settleMissed,
  type MissedPayment,
} from "@/utils/missedPayments";
import { isTextEditingTarget } from "@/utils/isTextEditingTarget";
import * as React from "react";
import {
  formatDateToYYYYMMDD,
  parseStoredDate,
  toStoredDate,
} from "@/lib/utils";
import { syncTransferLeg } from "@/utils/transferSync";
import {
  hasScheduleEnded,
  catchUp,
  clockWentBack,
  movedTo,
  nextScheduleDate,
  isSkipped,
} from "@/utils/scheduleUtils";
import {
  findDuplicateRecurringInstances,
  findTransferPairs,
} from "@/utils/transactionMaintenance";
import { Transaction, Category, SubCategory } from "@/data/finance-data";
import { startOfDay } from "date-fns";
import { useCurrency } from "./CurrencyContext";
import { Payee } from "@/components/dialogs/AddEditPayeeDialog";
// import { useUser } from './UserContext'; // Replaced by useLedger
import { useLedger } from "./LedgerContext";
import { continuitySync } from "@/utils/continuitySync";
import { onReturnToApp } from "@/utils/returnToApp";
import { useContinuitySync } from "@/hooks/useContinuitySync";
import {
  useQuery,
  useQueryClient,
  QueryObserverResult,
} from "@tanstack/react-query";
import { useDataProvider } from "@/context/DataProviderContext";
import { ScheduledTransaction } from "@/types/dataProvider";
import { v4 as uuidv4 } from "uuid";
import { useToast } from "@/components/ui/use-toast";
import { calculateAccountStats } from "@/utils/accountUtils";
import { ToastAction } from "@/components/ui/toast";
import { recordChanges, type ChangeMeta } from "@/utils/changeHistory";
import { SafetyBackupFailedError } from "@/utils/safetyBackup";

interface TransactionToDelete {
  id: string;
  transfer_id?: string;
  /** A date still to come: it is skipped on its schedule instead. */
  is_projected?: boolean;
  recurrence_id?: string;
  date?: string;
}

interface OperationProgress {
  title?: string;
  description?: string;
  stage: string;
  progress: number;
  totalStages: number;
}

interface TransactionsContextType {
  /** All user transactions, sorted by date (descending by default) */
  transactions: Transaction[];
  /** Refetches the transaction list from the data provider */
  refetchTransactions: () => Promise<QueryObserverResult<Transaction[], Error>>;

  /** List of all payees (vendors) that are NOT accounts */
  vendors: Payee[];
  /** List of all accounts (checking, savings, etc.) */
  accounts: Payee[];
  /** List of all unique categories */
  categories: Category[];
  /** Map of account names to their currency codes */
  accountCurrencyMap: Map<string, string>;

  /** Adds a new transaction and invalidates related queries */
  addTransaction: (
    transaction: Omit<
      Transaction,
      | "id"
      | "currency"
      | "created_at"
      | "transfer_id"
      | "user_id"
      | "is_scheduled_origin"
    > & {
      date: string;
      receivingAmount?: number;
      recurrenceFrequency?: string;
      recurrenceEndDate?: string;
      /** Save one row even if the payee is an account (used by Duplicate). */
      singleSided?: boolean;
    },
  ) => Promise<Transaction>;
  /** Updates an existing transaction */
  updateTransaction: (
    transaction: Transaction & {
      receivingAmount?: number;
      startRepeating?: boolean;
    },
  ) => void;
  /** Deletes a transaction by ID, or by transfer_id if provided */
  deleteTransaction: (transactionId: string, transfer_id?: string) => void;
  /** Bulk deletes multiple transactions */
  deleteMultipleTransactions: (
    transactionsToDelete: TransactionToDelete[],
    options?: { record?: ChangeMeta },
  ) => void;
  /** Wipes ALL data for the ledger */
  clearAllTransactions: (options?: {
    keepSafetyBackups?: boolean;
  }) => Promise<void>;
  /** Generates random demo data for testing */
  /**
   * Replaces all data with demo data. Rejects with SafetyBackupFailedError
   * when no safety copy could be made; call again with
   * `continueWithoutCopy` once the person agrees.
   */
  generateDiverseDemoData: (options?: {
    continueWithoutCopy?: boolean;
  }) => Promise<void>;

  refetchVendors: () => Promise<QueryObserverResult<Payee[], Error>>;
  refetchAccounts: () => Promise<QueryObserverResult<Payee[], Error>>;
  refetchCategories: () => Promise<QueryObserverResult<Category[], Error>>;
  refetchSubCategories: () => Promise<
    QueryObserverResult<SubCategory[], Error>
  >;

  /** Invalidates all major query keys to force data refresh */
  invalidateAllData: () => Promise<void>;

  /** Checks for due scheduled transactions and creates real transactions from them */
  processScheduledTransactions: () => Promise<void>;
  /** Scheduled payments whose day passed while the app was closed. */
  missedPayments: MissedPayment[];
  /** Records missed payments on their own day, or leaves them out. */
  settleMissedPayments: (
    payments: MissedPayment[],
    add: boolean,
  ) => Promise<void>;

  /** Current progress of a long-running operation (like import or demo generation) */
  operationProgress: OperationProgress | null;
  setOperationProgress: (progress: OperationProgress | null) => void;

  isLoadingTransactions: boolean;
  isLoadingVendors: boolean;
  isLoadingAccounts: boolean;
  isLoadingCategories: boolean;
  isLoadingSubCategories: boolean;

  /** List of defined sub-categories */
  subCategories: SubCategory[];
  /** Union of defined sub-categories and those found in transactions */
  allSubCategories: string[];

  scheduledTransactions: ScheduledTransaction[];
  isLoadingScheduledTransactions: boolean;
  refetchScheduledTransactions: () => Promise<
    QueryObserverResult<ScheduledTransaction[], Error>
  >;

  addScheduledTransaction: (
    transaction: Omit<ScheduledTransaction, "id" | "created_at"> & {
      receivingAmount?: number;
      /** Days it already missed, to record as transactions. */
      recordDates?: string[];
    },
  ) => Promise<void>;
  updateScheduledTransaction: (
    transaction: ScheduledTransaction & { receivingAmount?: number },
  ) => Promise<void>;
  unlinkScheduledTransaction: (transferId: string) => Promise<void>;
  deleteScheduledTransaction: (id: string) => Promise<void>;
  /**
   * Deletes schedules, and with them any transactions given, as one step with
   * one Undo ("Delete series" on a transaction that already happened).
   */
  deleteMultipleScheduledTransactions: (
    ids: string[],
    transactionIds?: string[],
  ) => Promise<void>;

  /**
   * Finds pairs that look like the two legs of a transfer. Nothing is changed:
   * the user reviews the suggestions and links the ones that are real.
   */
  findTransferSuggestions: (
    batch?: Transaction[],
  ) => [Transaction, Transaction][];
  /** Links the given pairs as transfers; returns how many were linked. */
  linkTransferPairs: (
    pairs: [Transaction, Transaction][],
    options?: { keepCategories?: boolean },
  ) => Promise<{ count: number; runId: string | null }>;
  /** Unlinks a transfer pair using the transfer ID */
  unlinkTransaction: (transferId: string) => Promise<void>;
  /** Manually links two transactions as a transfer */
  linkTransactions: (id1: string, id2: string) => Promise<void>;

  /** Soft delete management for other entities */
  deleteBudget: (id: string) => void;
  /** Deletes several budgets as one step: one message, one Undo. */
  deleteBudgets: (ids: string[]) => void;
  deleteEntity: (
    type: "vendor" | "account" | "category",
    ids: string[],
  ) => void;
  hiddenBudgetIds: Set<string>;

  /** Scans for duplicate transactions (same recurrence_id and date) and removes them */
  cleanUpDuplicates: () => Promise<number>;
}

const TransactionsContext = React.createContext<
  TransactionsContextType | undefined
>(undefined);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const transformPayeeData = (data: any[]): Payee[] => {
  if (!data) return [];
  return data
    .map((item) => ({
      id: item.id,
      name: item.name,
      is_account: item.is_account,
      created_at: item.created_at,
      account_id: item.account_id,
      currency: item.currency,
      starting_balance: item.starting_balance,
      remarks: item.remarks,
      running_balance: item.running_balance,
      totalTransactions: item.total_transactions || 0,
      type: item.type,
      credit_limit: item.credit_limit,
      hidden: item.hidden,
      closed: item.closed,
      min_balance: item.min_balance,
      sort_order: item.sort_order,
    }))
    .sort((a, b) =>
      a.is_account ? compareForPicking(a, b) : a.name.localeCompare(b.name),
    );
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const transformCategoryData = (data: any[]): Category[] => {
  if (!data) return [];
  return data
    .map((item) => ({
      id: item.id,
      name: item.name,
      user_id: item.user_id,
      created_at: item.created_at,
      totalTransactions: item.total_transactions || 0,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * The figure of a transfer's other side: the opposite sign, and in the other
 * account's own currency when the two differ.
 */
const arrivingSide = (
  leaving: { amount: number; currency: string; vendor: string },
  receivingAmount: number | undefined,
  accounts: { name: string; currency?: string | null }[],
) => {
  const currency =
    accounts.find((a) => a.name === leaving.vendor)?.currency ||
    leaving.currency;
  const size =
    currency !== leaving.currency && receivingAmount
      ? Math.abs(receivingAmount)
      : Math.abs(leaving.amount);
  return { amount: leaving.amount < 0 ? size : -size, currency };
};

export const TransactionsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const queryClient = useQueryClient();
  const { convertBetweenCurrencies: _convert } = useCurrency();
  // const { user } = useUser();
  const { activeLedger, refreshLedgers } = useLedger();
  const { triggerExport } = useContinuitySync();
  const ledgerId = activeLedger?.id || "";

  const [operationProgress, setOperationProgress] =
    React.useState<OperationProgress | null>(null);
  const operationProgressRef = React.useRef(operationProgress);
  React.useEffect(() => {
    operationProgressRef.current = operationProgress;
  }, [operationProgress]);

  const dataProvider = useDataProvider();

  const convertBetweenCurrenciesRef = React.useRef(_convert);
  React.useEffect(() => {
    convertBetweenCurrenciesRef.current = _convert;
  }, [_convert]);

  const { toast, dismiss } = useToast();
  const lastToastIdRef = React.useRef<string | null>(null);
  const {
    data: rawTransactions = [],
    isLoading: isLoadingTransactions,
    refetch: refetchTransactions,
  } = useQuery<Transaction[], Error>({
    queryKey: ["transactions", ledgerId],
    queryFn: async () => {
      if (!ledgerId) return [];
      const txs = await dataProvider.getTransactions(ledgerId);

      return txs;
    },
    enabled: !!ledgerId && !operationProgress, // Only run if ledger is active and no long operation running
  });

  const {
    data: rawScheduledTransactions = [],
    isLoading: isLoadingScheduledTransactions,
    refetch: refetchScheduledTransactions,
  } = useQuery({
    queryKey: ["scheduledTransactions", ledgerId],
    queryFn: async () => {
      if (!ledgerId) return [];
      return await dataProvider.getScheduledTransactions(ledgerId);
    },
    enabled: !!ledgerId && !operationProgress,
  });

  // Undo System State
  const [hiddenTransactionIds, setHiddenTransactionIds] = React.useState<
    Set<string>
  >(new Set());
  const [hiddenScheduledIds, setHiddenScheduledIds] = React.useState<
    Set<string>
  >(new Set());
  const [hiddenBudgetIds, setHiddenBudgetIds] = React.useState<Set<string>>(
    new Set(),
  );
  const [hiddenEntityIds, setHiddenEntityIds] = React.useState<
    Map<string, Set<string>>
  >(new Map()); // Type -> Set<ID>

  const undoStackRef = React.useRef<
    {
      id: string; // Action ID
      type:
        | "DELETE_TRANSACTION"
        | "DELETE_SCHEDULE"
        | "DELETE_BUDGET"
        | "DELETE_ENTITY";
      payload: {
        ids: string[];
        transferIds?: string[];
        entityType?: string; // For generic entities
        /** Transactions that went with a deleted schedule. */
        transactionIds?: string[];
      };
      timeoutId: NodeJS.Timeout;
    }[]
  >([]);

  // Derived transactions list (hiding soft-deleted items)
  const transactions = React.useMemo(() => {
    if (hiddenTransactionIds.size === 0) return rawTransactions;
    return rawTransactions.filter((t) => !hiddenTransactionIds.has(t.id));
  }, [rawTransactions, hiddenTransactionIds]);

  const scheduledTransactions = React.useMemo(() => {
    if (hiddenScheduledIds.size === 0) return rawScheduledTransactions;
    return rawScheduledTransactions.filter(
      (t) => !hiddenScheduledIds.has(t.id),
    );
  }, [rawScheduledTransactions, hiddenScheduledIds]);

  // Undo Function
  const undoLastAction = React.useCallback(() => {
    if (lastToastIdRef.current) {
      dismiss(lastToastIdRef.current);
      lastToastIdRef.current = null;
    }

    const lastAction = undoStackRef.current.pop();
    if (!lastAction) return;

    clearTimeout(lastAction.timeoutId);

    if (lastAction.type === "DELETE_TRANSACTION") {
      setHiddenTransactionIds((prev) => {
        const next = new Set(prev);
        lastAction.payload.ids.forEach((id) => next.delete(id));
        return next;
      });
    } else if (lastAction.type === "DELETE_SCHEDULE") {
      setHiddenScheduledIds((prev) => {
        const next = new Set(prev);
        lastAction.payload.ids.forEach((id) => next.delete(id));
        return next;
      });
      setHiddenTransactionIds((prev) => {
        const next = new Set(prev);
        lastAction.payload.transactionIds?.forEach((id) => next.delete(id));
        return next;
      });
    } else if (lastAction.type === "DELETE_BUDGET") {
      setHiddenBudgetIds((prev) => {
        const next = new Set(prev);
        lastAction.payload.ids.forEach((id) => next.delete(id));
        return next;
      });
    } else if (lastAction.type === "DELETE_ENTITY") {
      const type = lastAction.payload.entityType;
      if (type) {
        setHiddenEntityIds((prev) => {
          const next = new Map(prev);
          const currentSet = new Set(next.get(type) || []);
          lastAction.payload.ids.forEach((id) => currentSet.delete(id));
          next.set(type, currentSet);
          return next;
        });
      }
    }
  }, [dismiss]);

  // Keyboard Shortcut
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) {
        // In a text field Cmd/Ctrl+Z undoes the typing, not the last delete.
        if (isTextEditingTarget(e.target)) return;
        e.preventDefault();
        undoLastAction();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undoLastAction]);

  // ... (transactions query above)

  const {
    data: vendors = [],
    isLoading: isLoadingVendors,
    refetch: refetchVendors,
  } = useQuery({
    queryKey: ["vendors", ledgerId, transactions.length],
    queryFn: async () => {
      // Local or Auth logic
      if (!ledgerId) return [];

      // dataProvider.getAllVendors() might return ALL if it ignores ID (LocalDataProvider does).
      // But if we wanted per-user:
      // const allVendors = await dataProvider.getAllVendors(userId);
      // LocalDataProvider.getAllVendors() takes 0 args. It returns all.
      // So filtering should happen here or provider should accept ID.
      // For now, let's assume it returns all and we filter in memory or rely on single-user local DB.
      // LocalDataProvider.getAllVendors() takes 0 args. It returns all.
      // So filtering should happen here or provider should accept ID.
      // For now, let's assume it returns all and we filter in memory or rely on single-user local DB.
      const allVendors = await dataProvider.getAllVendors(ledgerId);

      // Filter for payees (is_account=false usually for "Vendors" list, but we return all Payees here?)
      // transformPayeeData handles shaping.
      // Let's return all for now as context provides 'vendors' and 'accounts'.

      const payees = allVendors.filter((v) => !v.is_account);

      return payees.map((v) => {
        const count = transactions.filter((t) => t.vendor === v.name).length;
        return {
          ...v,
          total_transactions: count,
        };
      });
    },
    enabled: !operationProgress,
    select: transformPayeeData,
  });

  const {
    data: accounts = [],
    isLoading: isLoadingAccounts,
    refetch: refetchAccounts,
  } = useQuery({
    queryKey: ["accounts", ledgerId, transactions], // Depend on transactions for balance calc
    queryFn: async () => {
      if (!ledgerId) return [];
      const allVendors = await dataProvider.getAllVendors(ledgerId);
      const accountVendors = allVendors.filter((v) => v.is_account);
      const allAccountsDetails = await dataProvider.getAllAccounts(ledgerId);
      const accountMap = new Map(allAccountsDetails.map((a) => [a.id, a]));

      const nameToAccountMap = new Map<
        string,
        (typeof allAccountsDetails)[0]
      >();
      allVendors.forEach((v) => {
        if (v.is_account && v.account_id) {
          const acc = accountMap.get(v.account_id);
          if (acc) nameToAccountMap.set(v.name.trim().toLowerCase(), acc);
        }
      });

      // Optimized: Pre-calculate balances and counts in a single pass
      const { balances, sourceCounts, vendorCounts } =
        calculateAccountStats(transactions);

      return await Promise.all(
        accountVendors.map(async (v) => {
          let accountDetails = v.account_id
            ? accountMap.get(v.account_id)
            : undefined;
          if (!accountDetails) {
            accountDetails = nameToAccountMap.get(v.name.trim().toLowerCase());
          }

          const startingBalance = accountDetails?.starting_balance || 0;
          const currency =
            accountDetails?.currency ||
            (await dataProvider.getAccountCurrency(v.name, ledgerId));
          const type = accountDetails?.type;
          const creditLimit = accountDetails?.credit_limit;
          // Notes live on the account too: without them the edit window
          // opens empty and saving would wipe them.
          const { hidden, closed, min_balance, sort_order, remarks } =
            accountDetails ?? {};

          const vNameNormalized = v.name.trim().toLowerCase();

          const totalTransactionAmount = balances.get(vNameNormalized) || 0;
          const runningBalance = startingBalance + totalTransactionAmount;

          const sourceCount = sourceCounts.get(vNameNormalized) || 0;
          const vendorCount = vendorCounts.get(v.name) || 0;
          const count = sourceCount + vendorCount;

          return {
            ...v,
            currency,
            total_transactions: count,
            starting_balance: startingBalance,
            running_balance: runningBalance,
            type: type,
            credit_limit: creditLimit,
            hidden,
            closed,
            min_balance,
            sort_order,
            remarks,
          };
        }),
      );
    },
    enabled: !operationProgress,
    select: transformPayeeData,
  });

  const {
    data: categories = [],
    isLoading: isLoadingCategories,
    refetch: refetchCategories,
  } = useQuery({
    queryKey: ["categories", ledgerId, transactions.length],
    queryFn: async () => {
      if (!ledgerId) return [];
      const cats = await dataProvider.getUserCategories(ledgerId);
      return cats.map((c) => ({
        ...c,
        total_transactions: transactions.filter((t) => t.category === c.name)
          .length,
      }));
    },
    enabled: !operationProgress,
    select: transformCategoryData,
  });

  const {
    data: subCategories = [],
    isLoading: isLoadingSubCategories,
    refetch: refetchSubCategories,
  } = useQuery<SubCategory[], Error>({
    queryKey: ["sub_categories", ledgerId],
    queryFn: async () => {
      if (!ledgerId) return [];
      return await dataProvider.getSubCategories(ledgerId);
    },
    enabled: !operationProgress,
  });

  const accountCurrencyMap = React.useMemo(() => {
    const newMap = new Map<string, string>();
    accounts.forEach((account) => {
      if (account.name && account.currency) {
        newMap.set(account.name, account.currency);
      }
    });
    return newMap;
  }, [accounts]);

  const invalidateAllData = React.useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    await queryClient.invalidateQueries({ queryKey: ["vendors"] });
    await queryClient.invalidateQueries({ queryKey: ["accounts"] });
    await queryClient.invalidateQueries({ queryKey: ["categories"] });
    await queryClient.invalidateQueries({ queryKey: ["subCategories"] });
    await queryClient.invalidateQueries({ queryKey: ["sub_categories"] });
    await queryClient.invalidateQueries({
      queryKey: ["scheduledTransactions"],
    });
    await refetchScheduledTransactions();
  }, [queryClient, refetchScheduledTransactions]);

  // ... (existing queries)

  // Helper for Undo Toasts
  const showUndoToast = React.useCallback(
    (count: number, itemLabel: string) => {
      const { id } = toast({
        title: "Deleted",
        description: `${count} ${itemLabel}${count > 1 ? "s" : ""} deleted.`,
        action: (
          <ToastAction
            altText="Undo"
            onClick={(e) => {
              e.preventDefault();
              undoLastAction();
            }}
          >
            Undo
          </ToastAction>
        ),
        duration: 7000,
      });
      lastToastIdRef.current = id;
    },
    [undoLastAction, toast],
  );

  // Implement basic add/update/delete using DataProvider directly
  // replacing transactionsService
  const addTransaction = React.useCallback(
    async (
      input: Omit<
        Transaction,
        | "id"
        | "currency"
        | "created_at"
        | "transfer_id"
        | "user_id"
        | "is_scheduled_origin"
      > & {
        date: string;
        receivingAmount?: number;
        recurrenceFrequency?: string;
        recurrenceEndDate?: string;
        singleSided?: boolean;
      },
    ) => {
      // Check if it's a transfer
      // In our app, a transfer is identified if the vendor name matches an account name
      const { singleSided, ...transaction } = input;
      const isTransfer =
        !singleSided && accounts.some((acc) => acc.name === transaction.vendor);
      // A row that already belongs to a schedule must not start another one.
      const { recurrence_frequency, recurrence_id, is_scheduled_origin } =
        transaction as Partial<Transaction>;
      const repeats =
        !recurrence_id &&
        !is_scheduled_origin &&
        !!recurrence_frequency &&
        recurrence_frequency !== "None";

      if (isTransfer) {
        const transferId = uuidv4();

        // Source transaction
        const sourceTransaction = {
          ...transaction,
          transfer_id: transferId,
          user_id: ledgerId,
          category: "Transfer",
          date: toStoredDate(transaction.date),
        };
        // Destructure receivingAmount as we don't store it in the source side amount field directly usually
        // but the dialog sends it.
        const { receivingAmount: _receivingAmount, ...cleanSource } =
          sourceTransaction;

        // Destination transaction
        const destTransaction = {
          ...transaction,
          account: transaction.vendor, // Swap account and vendor
          vendor: transaction.account,
          // The other leg always has the opposite sign. A typed receiving
          // amount (another currency) only supplies the size, never the sign.
          amount: transaction.receivingAmount
            ? transaction.amount < 0
              ? Math.abs(transaction.receivingAmount)
              : -Math.abs(transaction.receivingAmount)
            : -transaction.amount,
          // This leg lives in the destination account, so it takes that
          // account's currency, not the source's.
          currency:
            accounts.find((acc) => acc.name === transaction.vendor)?.currency ||
            (transaction as Record<string, unknown>).currency,
          transfer_id: transferId,
          user_id: ledgerId,
          category: "Transfer",
          date: toStoredDate(transaction.date),
        };
        const { receivingAmount: _receivingAmount2, ...cleanDest } =
          destTransaction;

        const legs = [cleanSource, cleanDest] as unknown as Parameters<
          typeof dataProvider.addRepeatingTransactions
        >[0];
        let source;
        if (repeats) {
          [source] = await dataProvider.addRepeatingTransactions(legs);
        } else {
          source = await dataProvider.addTransaction(legs[0]);
          await dataProvider.addTransaction(legs[1]);
        }
        await dataProvider.ensureCategoryExists("Transfer", ledgerId);
        await invalidateAllData();
        triggerExport();
        return source;
      } else {
        const row = {
          ...transaction,
          user_id: ledgerId,
          date: toStoredDate(transaction.date),
        } as unknown as Parameters<typeof dataProvider.addTransaction>[0];
        const added = repeats
          ? (await dataProvider.addRepeatingTransactions([row]))[0]
          : await dataProvider.addTransaction(row);
        await invalidateAllData();
        triggerExport();
        return added;
      }
    },
    [accounts, ledgerId, dataProvider, invalidateAllData, triggerExport],
  );
  const updateTransaction = React.useCallback(
    async (
      input: Transaction & {
        receivingAmount?: number;
        /** A repeat was chosen for a row that has no schedule yet. */
        startRepeating?: boolean;
      },
    ) => {
      const { startRepeating, ...edited } = input;
      let transaction = edited;
      // The form hands over a plain "yyyy-MM-dd"; store it as local noon.
      transaction = { ...transaction, date: toStoredDate(transaction.date) };

      // Read before saving: the other side only follows what changes.
      const previous = await dataProvider.getTransactionById(transaction.id);

      // 1. Update the primary transaction
      await dataProvider.updateTransaction(transaction);

      // 2. Check for transfer pair to sync updates
      if (previous && transaction.transfer_id) {
        const pair = (
          await dataProvider.getTransactionsByTransferId(
            transaction.transfer_id,
          )
        ).find(
          (t) => t.id !== transaction.id && t.user_id === previous.user_id,
        );
        if (pair) {
          const synced = syncTransferLeg(
            previous,
            transaction,
            pair,
            new Set(accounts.map((account) => account.name)),
            transaction.receivingAmount,
          );
          await dataProvider.updateTransaction({
            ...synced,
            recurrence_frequency: transaction.recurrence_frequency,
            recurrence_end_date: transaction.recurrence_end_date,
          });
        }
      }

      if (startRepeating) {
        const legs = transaction.transfer_id
          ? await dataProvider.getTransactionsByTransferId(
              transaction.transfer_id,
            )
          : [transaction];
        await dataProvider.startRepeating(
          legs
            .filter((t) => t.user_id === transaction.user_id)
            .map((t) => t.id),
        );
      }

      await invalidateAllData();
      triggerExport();
    },
    [accounts, dataProvider, invalidateAllData, triggerExport],
  );

  const deleteMultipleTransactions = React.useCallback(
    async (
      items: {
        id: string;
        transfer_id?: string;
        is_projected?: boolean;
        recurrence_id?: string;
        date?: string;
      }[],
      options?: { record?: ChangeMeta },
    ) => {
      // Separate real and projected items
      const realItems = [];
      const projectedItems = [];

      for (const item of items) {
        if (item.is_projected || item.id.startsWith("proj_")) {
          projectedItems.push(item);
        } else {
          realItems.push(item);
        }
      }

      // 1. Handle Real Transactions (Soft Delete)
      if (realItems.length > 0) {
        const idsToDelete = new Set<string>();

        // Resolve all IDs to delete (handling transfers)
        realItems.forEach((item) => {
          if (item.transfer_id) {
            transactions
              .filter((t) => t.transfer_id === item.transfer_id)
              .forEach((t) => idsToDelete.add(t.id));
          } else {
            idsToDelete.add(item.id);
          }
        });

        const finalIds = Array.from(idsToDelete);
        if (finalIds.length === 0) return;

        // 1. Soft Delete: Hide immediately
        setHiddenTransactionIds((prev) => {
          const next = new Set(prev);
          finalIds.forEach((id) => next.add(id));
          return next;
        });

        // 2. Schedule Permanent Delete
        const timeoutId = setTimeout(async () => {
          // Perform actual delete
          const remove = async () => {
            if (typeof dataProvider.deleteMultipleTransactions === "function") {
              await dataProvider.deleteMultipleTransactions(finalIds);
            } else {
              for (const id of finalIds) {
                await dataProvider.deleteTransaction(id);
              }
            }
          };
          // Recorded now, not on the click: an undone delete never happened.
          if (options?.record) {
            await recordChanges(
              dataProvider,
              { ...options.record, ids: finalIds, kinds: ["removed"] },
              remove,
            );
          } else {
            await remove();
          }
          // The history screen may already be open (the message's "View
          // changes" button leads there before this timer fires), so tell it
          // the run now exists instead of leaving it showing an empty list.
          await queryClient.invalidateQueries({ queryKey: ["changeRuns"] });

          // Clean up stack reference for this action (optional optimization)
          undoStackRef.current = undoStackRef.current.filter(
            (a) => a.timeoutId !== timeoutId,
          );

          // Clean up hidden IDs list (optional, but good for memory if refetch happens)
          // Actually, we must invalidate data now so the refetch happens and they are gone from 'rawTransactions'
          await invalidateAllData();
          setHiddenTransactionIds((prev) => {
            const next = new Set(prev);
            finalIds.forEach((id) => next.delete(id));
            return next;
          });
          triggerExport();
        }, 7000); // 7 seconds

        // 3. Push to Undo Stack
        undoStackRef.current.push({
          id: uuidv4(),
          type: "DELETE_TRANSACTION",
          payload: { ids: finalIds },
          timeoutId,
        });

        // 4. Show Toast
        showUndoToast(finalIds.length, "transaction");
      }

      // 2. Skip Projected Transactions (Add to ignored_dates)
      if (projectedItems.length > 0) {
        // Group by recurrence_id to minimize updates
        const skipMap = new Map<string, string[]>(); // recurrence_id -> dates[]

        for (const item of projectedItems) {
          if (item.recurrence_id && item.date) {
            const link = scheduledTransactions.find(
              (s) => s.id === item.recurrence_id,
            )?.transfer_id;
            // A transfer is two schedules: the date goes from both.
            const other = scheduledTransactions.find(
              (s) =>
                !!link && s.transfer_id === link && s.id !== item.recurrence_id,
            );
            if (
              other &&
              !projectedItems.some(
                (p) => p.recurrence_id === other.id && p.date === item.date,
              )
            ) {
              skipMap.set(other.id, [
                ...(skipMap.get(other.id) || []),
                item.date,
              ]);
            }
            const dates = skipMap.get(item.recurrence_id) || [];
            // Normalize date to YYYY-MM-DD or keep ISO depending on comparison logic.
            // Usually projected items have full ISO. Let's store full ISO but comparison usually is by day.
            // Let's assume strict equality for now or normalize in provider.
            dates.push(item.date);
            skipMap.set(item.recurrence_id, dates);
          }
        }

        for (const [recurrenceId, datesToSkip] of skipMap.entries()) {
          // We need to fetch the schedule first to get existing ignored_dates
          // We could add a method `addExceptionDate` to provider but fetching is safer for now.
          // Assuming we can find it in `scheduledTransactions` context state?
          // Yes, `scheduledTransactions` is in scope.
          const schedule = scheduledTransactions.find(
            (s) => s.id === recurrenceId,
          );
          if (schedule) {
            const currentIgnored = schedule.ignored_dates || [];
            const newIgnored = [...currentIgnored, ...datesToSkip];
            // Update
            await dataProvider.updateScheduledTransaction({
              ...schedule,
              ignored_dates: newIgnored,
            });
          }
        }
        triggerExport();
      }

      await invalidateAllData();
    },
    [
      transactions,
      dataProvider,
      invalidateAllData,
      queryClient,
      scheduledTransactions,
      showUndoToast,
      triggerExport,
    ],
  );

  const deleteTransaction = React.useCallback(
    async (id: string, transfer_id?: string) => {
      const idsToDelete: string[] = [];
      if (transfer_id) {
        // Find all transactions with this transfer_id
        const linked = transactions.filter(
          (t) => t.transfer_id === transfer_id,
        );
        linked.forEach((t) => idsToDelete.push(t.id));
      } else {
        idsToDelete.push(id);
      }

      // execute soft delete
      await deleteMultipleTransactions(idsToDelete.map((i) => ({ id: i })));
    },
    [transactions, deleteMultipleTransactions],
  );
  const clearAllTransactions = React.useCallback(
    async (options?: { keepSafetyBackups?: boolean }) => {
      try {
        setOperationProgress({
          title: "Resetting data",
          description: "Clearing existing data...",
          stage: "Clearing existing data...",
          progress: 5,
          totalStages: 100,
        });

        // Cancel in-flight queries before destructive DB reset to avoid lock contention.
        await queryClient.cancelQueries();
        await new Promise((r) => setTimeout(r, 250));

        await dataProvider.clearAllData(options);

        setHiddenTransactionIds(new Set());
        setHiddenScheduledIds(new Set());
        setHiddenBudgetIds(new Set());
        setHiddenEntityIds(new Map());

        await invalidateAllData();
      } finally {
        setOperationProgress(null);
      }
    },
    [dataProvider, invalidateAllData, queryClient],
  );

  const addScheduledTransaction = React.useCallback(
    async (
      input: Omit<ScheduledTransaction, "id" | "created_at"> & {
        /** What arrives, when the two accounts differ in currency. */
        receivingAmount?: number;
        /** Days it already missed, to record as transactions. */
        recordDates?: string[];
      },
    ) => {
      const userId = ledgerId;
      const { receivingAmount, recordDates = [], ...transaction } = input;
      let scheduleId: string;

      // A payee named like an account is a transfer, unless the schedule was
      // saved as a normal payment ("Transfer between my accounts" off).
      const isTransfer =
        !transaction.single_sided &&
        accounts.some((acc) => acc.name === transaction.vendor);

      if (isTransfer) {
        const transferId = uuidv4();

        // Source
        const source = {
          ...transaction,
          transfer_id: transferId,
          user_id: userId,
          category: "Transfer",
          // Ensure date format or other fields are consistent
        };

        scheduleId = (await dataProvider.addScheduledTransaction(source)).id;

        // Destination
        const dest = {
          ...transaction,
          account: transaction.vendor,
          vendor: transaction.account,
          ...arrivingSide(transaction, receivingAmount, accounts),
          transfer_id: transferId,
          user_id: userId,
          category: "Transfer",
        };

        await dataProvider.addScheduledTransaction(dest);
      } else {
        const saved = await dataProvider.addScheduledTransaction({
          ...transaction,
          user_id: userId,
        });
        scheduleId = saved.id;
      }

      // Recorded the way the schedule itself posts one, so they belong to it.
      for (const date of recordDates) {
        await addTransaction({
          date: toStoredDate(date),
          account: transaction.account,
          vendor: transaction.vendor,
          category: transaction.category,
          sub_category: transaction.sub_category,
          amount: transaction.amount,
          remarks: transaction.remarks || "",
          ...(receivingAmount && { receivingAmount }),
          ...{ is_scheduled_origin: true, currency: transaction.currency },
          recurrence_id: scheduleId,
          singleSided: transaction.single_sided === true,
        });
      }

      await invalidateAllData();
      triggerExport();
    },
    [
      ledgerId,
      accounts,
      dataProvider,
      addTransaction,
      invalidateAllData,
      triggerExport,
    ],
  );

  const unlinkScheduledTransaction = React.useCallback(
    async (transferId: string) => {
      const userId = ledgerId;
      const pair = scheduledTransactions.filter(
        (t) => t.transfer_id === transferId,
      );

      for (const t of pair) {
        await dataProvider.updateScheduledTransaction({
          ...t,
          transfer_id: null, // Clear link
          user_id: userId,
        });
      }
      await invalidateAllData();
      triggerExport();
    },
    [
      ledgerId,
      scheduledTransactions,
      dataProvider,
      invalidateAllData,
      triggerExport,
    ],
  );

  const updateScheduledTransaction = React.useCallback(
    async (input: ScheduledTransaction & { receivingAmount?: number }) => {
      const { receivingAmount, ...transaction } = input;
      // Ensure we preserve user_id or set it if missing
      const userId = transaction.user_id || ledgerId;

      // 1. Determine if this update makes it a Transfer
      const isTargetTransfer =
        !transaction.single_sided &&
        accounts.some((acc) => acc.name === transaction.vendor);
      const hasTransferId = !!transaction.transfer_id;

      if (hasTransferId && !isTargetTransfer) {
        // CASE: Converting FROM Transfer TO Normal
        // 1. Delete the paired transaction
        const pair = scheduledTransactions.find(
          (t) =>
            t.transfer_id === transaction.transfer_id &&
            t.id !== transaction.id,
        );
        if (pair) {
          // We delete the pair permanently/softly.
          // Let's use deleteMultiple to handle soft delete flow or just direct provider delete if we want to be silent?
          // Better to be safe and delete properly.
          await dataProvider.deleteScheduledTransaction(pair.id);
        }

        // 2. Update current transaction (remove transfer_id)
        await dataProvider.updateScheduledTransaction({
          ...transaction,
          transfer_id: null, // Clear it
          user_id: userId,
        });
      } else if (!hasTransferId && isTargetTransfer) {
        // CASE: Converting FROM Normal TO Transfer
        const transferId = uuidv4();

        // 1. Update current (Source) with transfer_id
        const sourceUpdate = {
          ...transaction,
          transfer_id: transferId,
          category: "Transfer",
          user_id: userId,
        };
        await dataProvider.updateScheduledTransaction(sourceUpdate);

        // 2. Create DESTINATION pair
        const dest = {
          ...transaction,
          account: transaction.vendor,
          vendor: transaction.account,
          ...arrivingSide(transaction, receivingAmount, accounts),
          transfer_id: transferId,
          user_id: userId,
          category: "Transfer",
          id: uuidv4(), // Ensure distinct ID
          created_at: new Date().toISOString(),
        };

        // We use addScheduledTransaction from provider directly to avoid the wrapper's "check for transfer" logic
        // which might try to create another pair if we called context's addScheduledTransaction.
        await dataProvider.addScheduledTransaction(dest);
      } else if (hasTransferId && isTargetTransfer) {
        // CASE: Updating an existing Transfer

        // 1. Update primary
        await dataProvider.updateScheduledTransaction({
          ...transaction,
          user_id: userId,
        });

        // 2. Sync Pair
        const pair = scheduledTransactions.find(
          (t) =>
            t.transfer_id === transaction.transfer_id &&
            t.id !== transaction.id,
        );
        if (pair) {
          const pairUpdate = {
            ...pair,
            date: transaction.date,
            frequency: transaction.frequency,
            repeat_on: transaction.repeat_on,
            weekend_rule: transaction.weekend_rule,
            end_date: transaction.end_date,
            remarks: transaction.remarks,
            // Decoupled fields:
            // amount: -transaction.amount, (User wants independent editing)
            // account/vendor still need to be swapped if the user changed the vendor(account) on the primary.

            // If user changed the "Vendor" (which is the target account), we need to update the pair's "Account".
            account: transaction.vendor,
            // The other side only changes its figure when one was typed.
            ...(receivingAmount
              ? arrivingSide(transaction, receivingAmount, accounts)
              : {}),

            // If user changed the "Account" (source), we need to update the pair's "Vendor".
            vendor: transaction.account,

            category: "Transfer",
            transfer_id: transaction.transfer_id, // Ensure kept
          };
          await dataProvider.updateScheduledTransaction({
            ...pairUpdate,
            user_id: userId,
          });
        }
      } else {
        // CASE: Normal Update (Normal -> Normal)
        await dataProvider.updateScheduledTransaction({
          ...transaction,
          user_id: userId,
        });
      }

      await invalidateAllData();
      triggerExport();
    },
    [
      ledgerId,
      accounts,
      dataProvider,
      invalidateAllData,
      scheduledTransactions,
      triggerExport,
    ],
  );

  const deleteMultipleScheduledTransactions = React.useCallback(
    async (ids: string[], transactionIds: string[] = []) => {
      if (ids.length === 0) return;

      // Resolve all paired IDs
      const allIds = new Set(ids);
      ids.forEach((id) => {
        const tx = scheduledTransactions.find((t) => t.id === id);
        if (tx && tx.transfer_id) {
          scheduledTransactions
            .filter((t) => t.transfer_id === tx.transfer_id)
            .forEach((t) => allIds.add(t.id));
        }
      });

      const finalIds = Array.from(allIds);

      // 1. Soft Delete
      setHiddenScheduledIds((prev) => {
        const next = new Set(prev);
        finalIds.forEach((id) => next.add(id));
        return next;
      });
      // Both sides of a transfer go, as when deleting it on its own.
      const links = new Set(
        transactions
          .filter((t) => t.transfer_id && transactionIds.includes(t.id))
          .map((t) => t.transfer_id),
      );
      const finalTransactionIds = transactions
        .filter(
          (t) => transactionIds.includes(t.id) || links.has(t.transfer_id),
        )
        .map((t) => t.id);
      setHiddenTransactionIds(
        (prev) => new Set([...prev, ...finalTransactionIds]),
      );

      // 2. Schedule Permanent Delete
      const timeoutId = setTimeout(async () => {
        await dataProvider.deleteMultipleScheduledTransactions(finalIds);
        if (finalTransactionIds.length > 0) {
          await dataProvider.deleteMultipleTransactions(finalTransactionIds);
        }

        undoStackRef.current = undoStackRef.current.filter(
          (a) => a.timeoutId !== timeoutId,
        );
        await invalidateAllData();

        setHiddenScheduledIds((prev) => {
          const next = new Set(prev);
          finalIds.forEach((id) => next.delete(id));
          return next;
        });
        setHiddenTransactionIds((prev) => {
          const next = new Set(prev);
          finalTransactionIds.forEach((id) => next.delete(id));
          return next;
        });
        triggerExport();
      }, 7000);

      // 3. Push to Undo Stack
      undoStackRef.current.push({
        id: uuidv4(),
        type: "DELETE_SCHEDULE",
        payload: { ids: finalIds, transactionIds: finalTransactionIds },
        timeoutId,
      });

      // 4. Show Toast
      showUndoToast(finalIds.length, "scheduled transaction");
    },
    [
      transactions,
      scheduledTransactions,
      dataProvider,
      invalidateAllData,
      showUndoToast,
      triggerExport,
    ],
  );

  const deleteScheduledTransaction = React.useCallback(
    async (id: string) => {
      // Check if we have transfer_id passed or need to look it up
      // The signature in context is (id: string).
      // Let's resolve transfer_id from state if not passed.

      const idsToDelete = [id];

      // Look up transaction to see if it has transfer_id
      const tx = scheduledTransactions.find((t) => t.id === id);
      if (tx && tx.transfer_id) {
        const pair = scheduledTransactions.find(
          (t) => t.transfer_id === tx.transfer_id && t.id !== id,
        );
        if (pair) idsToDelete.push(pair.id);
      }

      await deleteMultipleScheduledTransactions(idsToDelete);
    },
    [scheduledTransactions, deleteMultipleScheduledTransactions],
  );

  // Deletes budgets as one step, so a bulk delete shows one message with one
  // Undo that brings all of them back (a toast shows one message at a time).
  const deleteBudgets = React.useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;

      // 1. Soft Delete
      setHiddenBudgetIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.add(id));
        return next;
      });

      // 2. Schedule Permanent Delete
      const timeoutId = setTimeout(async () => {
        for (const id of ids) {
          await dataProvider.deleteBudget(id);
        }

        undoStackRef.current = undoStackRef.current.filter(
          (a) => a.timeoutId !== timeoutId,
        );
        await invalidateAllData();

        setHiddenBudgetIds((prev) => {
          const next = new Set(prev);
          ids.forEach((id) => next.delete(id));
          return next;
        });
        triggerExport();
      }, 7000);

      // 3. Push to Undo Stack
      undoStackRef.current.push({
        id: uuidv4(),
        type: "DELETE_BUDGET",
        payload: { ids },
        timeoutId,
      });

      // 4. Show Toast
      showUndoToast(ids.length, "budget");
    },
    [dataProvider, invalidateAllData, showUndoToast, triggerExport],
  );

  const deleteBudget = React.useCallback(
    (id: string) => deleteBudgets([id]),
    [deleteBudgets],
  );

  const deleteEntity = React.useCallback(
    (type: "vendor" | "account" | "category", ids: string[]) => {
      if (ids.length === 0) return;

      // 1. Soft Delete
      setHiddenEntityIds((prev) => {
        const next = new Map(prev);
        const currentSet = new Set(next.get(type) || []);
        ids.forEach((id) => currentSet.add(id));
        next.set(type, currentSet);
        return next;
      });

      // 2. Schedule Permanent Delete
      const timeoutId = setTimeout(async () => {
        // Same deletes as the Local API: each also removes the recurring
        // transactions and budgets that use the name in this ledger.
        for (const id of ids) {
          if (type === "category") {
            await dataProvider.deleteCategory(id);
          } else {
            await dataProvider.deletePayee(id);
          }
        }

        undoStackRef.current = undoStackRef.current.filter(
          (a) => a.timeoutId !== timeoutId,
        );
        await invalidateAllData();

        setHiddenEntityIds((prev) => {
          const next = new Map(prev);
          const currentSet = new Set(next.get(type) || []);
          ids.forEach((id) => currentSet.delete(id));
          next.set(type, currentSet);
          return next;
        });
        triggerExport();
      }, 7000);

      // 3. Push to Undo Stack
      undoStackRef.current.push({
        id: uuidv4(),
        type: "DELETE_ENTITY",
        payload: { ids, entityType: type },
        timeoutId,
      });

      showUndoToast(ids.length, type);
    },
    [showUndoToast, invalidateAllData, triggerExport, dataProvider],
  );

  const cleanUpDuplicates = React.useCallback(async () => {
    // Shared with the Local API; see src/utils/transactionMaintenance.ts.
    const duplicatesToDelete = findDuplicateRecurringInstances(transactions);

    if (duplicatesToDelete.length > 0) {
      // Log removed
      await deleteMultipleTransactions(
        duplicatesToDelete.map((id) => ({ id })),
        { record: { ledgerId, action: "cleanup_duplicates" } },
      );
      // toast is shown by deleteMultipleTransactions usually?
      // deleteMultipleTransactions shows "X transactions deleted" toast.
      // But maybe we want a specific message.
      // deleteMultipleTransactions has built-in toast.
    }

    return duplicatesToDelete.length;
  }, [transactions, deleteMultipleTransactions, ledgerId]);

  const findTransferSuggestions = React.useCallback(
    (batch?: Transaction[]) => {
      const listToScan = batch || transactions;
      if (listToScan.length < 2) return [];
      // Shared with the Local API; see src/utils/transactionMaintenance.ts.
      return findTransferPairs(listToScan);
    },
    [transactions],
  );

  const linkTransferPairs = React.useCallback(
    async (
      pairs: [Transaction, Transaction][],
      options?: { keepCategories?: boolean },
    ) => {
      if (pairs.length === 0) return { count: 0, runId: null };
      const { runId } = await recordChanges(
        dataProvider,
        {
          ledgerId,
          action: "link_transfers",
          kinds: ["changed"],
          ids: pairs.flat().map((t) => t.id),
        },
        async () => {
          for (const [t1, t2] of pairs) {
            await dataProvider.linkTransactionsAsTransfer(
              t1.id,
              t2.id,
              undefined,
              options,
            );
          }
        },
      );
      await invalidateAllData();
      triggerExport();
      return { count: pairs.length, runId };
    },
    [dataProvider, invalidateAllData, triggerExport, ledgerId],
  );

  const unlinkTransaction = React.useCallback(
    async (transferId: string) => {
      console.log(
        "[TransactionsContext] unlinkTransaction called with:",
        transferId,
      );
      try {
        await dataProvider.unlinkTransactions(transferId);
        console.log(
          "[TransactionsContext] dataProvider.unlinkTransactions completed",
        );
        await invalidateAllData();
        console.log("[TransactionsContext] invalidateAllData completed");
        triggerExport();
      } catch (error) {
        console.error("[TransactionsContext] unlinkTransaction failed:", error);
      }
    },
    [dataProvider, invalidateAllData, triggerExport],
  );

  const linkTransactions = React.useCallback(
    async (id1: string, id2: string) => {
      const transferId = uuidv4();
      await dataProvider.linkTransactionsAsTransfer(id1, id2, transferId, {
        keepCategories: true,
      });
      await invalidateAllData();
      triggerExport();
    },
    [dataProvider, invalidateAllData, triggerExport],
  );

  const generateDiverseDemoData = React.useCallback(
    async (options: { continueWithoutCopy?: boolean } = {}) => {
      try {
        await import("@/utils/demoDataGenerator").then(async (mod) => {
          // Set progress FIRST to trigger query disabling
          setOperationProgress({
            title: "Generating demo data",
            description: "Initializing...",
            stage: "Initializing",
            progress: 0,
            totalStages: 100,
          });

          // Forcefully cancel all running queries to release DB locks
          await queryClient.cancelQueries();

          // Wait for React to update and queries to disable/cancel
          await new Promise((r) => setTimeout(r, 1000));

          await mod.generateDiverseDemoData(
            dataProvider,
            (progress) => {
              setOperationProgress({
                title: "Generating demo data",
                description: progress.stage,
                stage: progress.stage,
                progress: progress.progress,
                totalStages: progress.totalStages,
              });
            },
            { continueWithoutCopy: options.continueWithoutCopy },
          );
        });

        // Cleanup and refresh
        // Instead of entering the first ledger, we logout to let user choose
        await refreshLedgers();

        // Logout sequence
        localStorage.removeItem("activeLedgerId");
        localStorage.setItem("userLoggedOut", "true");

        // Force reload to reset application state
        window.location.reload();

        // The codes below won't be reached due to reload, but kept for logic flow correctness if reload was opt
        /* 
      const ledgers = await dataProvider.getLedgers();
      if (ledgers.length > 0) {
        await switchLedger(ledgers[0].id);
      }
      await invalidateAllData();
      await refetchTransactions();
      */
      } catch (error) {
        console.error("Failed to generate demo data:", error);
        setOperationProgress(null);
        // Nothing was changed; the screen asks whether to go on without a copy.
        if (error instanceof SafetyBackupFailedError) throw error;
      }
    },
    [dataProvider, refreshLedgers, queryClient],
  );

  // One pass at a time. The pass runs again whenever the lists reload, and a
  // second pass that started from a stale list created the same due occurrence
  // twice (three copies of one bill on one day).
  const isProcessingSchedulesRef = React.useRef(false);

  const processScheduledTransactions = React.useCallback(async () => {
    // Without the accounts a transfer looks like a payment, and only its first
    // side was added.
    if (
      isLoadingScheduledTransactions ||
      isLoadingAccounts ||
      scheduledTransactions.length === 0 ||
      operationProgress ||
      isProcessingSchedulesRef.current
    )
      return;
    isProcessingSchedulesRef.current = true;
    try {
      // Read the schedules fresh: the copy in state may still hold the date a
      // previous pass already used and moved on from.
      const freshSchedules =
        await dataProvider.getScheduledTransactions(ledgerId);

      // console.log("Checking for due scheduled transactions...");
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Normalize to start of day for comparison

      let processedCount = 0;
      // A transfer is stored as two schedules, one per account. Each one posts
      // the whole transfer, so only the first one met in this pass may post it
      // (both still move to their next date), or it posted twice.
      const postedTransfers = new Set<string>();
      // What schedules have already added, by schedule and day. The app can be
      // closed after a payment was saved but before its schedule moved on; the
      // next pass must then only move the schedule. Read once, when needed.
      let postedBefore: Set<string> | null = null;
      const postKey = (scheduleId: string, day: Date) =>
        `${scheduleId} ${formatDateToYYYYMMDD(day)}`;

      for (const st of freshSchedules) {
        if (operationProgressRef.current) break; // Break loop if an operation is in progress

        const putRight = clockWentBack(st, today);
        if (putRight) {
          // The next pass goes on from the date it is back on.
          await dataProvider.updateScheduledTransaction({ ...st, ...putRight });
          processedCount++;
          continue;
        }

        // A plain "yyyy-MM-dd" is that day, not midnight UTC (which west of
        // UTC is the evening before and made today's occurrence look past).
        const nextDate = parseStoredDate(st.date);
        nextDate.setHours(0, 0, 0, 0);

        const moveOn = (next: Date) =>
          dataProvider.updateScheduledTransaction({
            ...st,
            ...movedTo(st, next),
          });

        // A schedule past its end date creates nothing more.
        if (hasScheduleEnded(st.end_date, nextDate)) continue;

        // A day that passed without the app open is not posted by itself: the
        // schedule moves on, and Transactions asks about the day it missed.
        if (nextDate < today) {
          await dataProvider.updateScheduledTransaction({
            ...st,
            ...catchUp(st),
          });
          // When it lands on today, the next pass posts it from the new date.
          processedCount++;
          continue;
        }

        // If scheduled date is today (or past due - but past due is handled above now)
        // The only case leftover here is nextDate === today (after normalization)
        // Or if logic above failed?      if (operationProgressRef.current) break;

        // Check if due
        // The nextDate variable is already defined above the loop.
        if (nextDate <= today) {
          // Double check ref before async
          if (operationProgressRef.current) break;

          // Check if this specific date (ISO string match) is in ignored_dates
          // Note: st.date is the "next scheduled date". If we skipped it, it should be in ignored_dates.
          // We need to compare st.date with ignored_dates.
          const isIgnored = isSkipped(st.ignored_dates, nextDate);

          if (isIgnored) {
            // Log removed
            // Advance without creating
            const newNextDate = nextScheduleDate(
              nextDate,
              startRule(st, nextDate),
            );

            await moveOn(newNextDate);

            processedCount++;
            continue;
          }

          // console.log(`Processing due transaction: ${st.vendor} due on ${st.date}`);

          // 1. Create Real Transaction
          const pair =
            st.transfer_id &&
            freshSchedules.find(
              (s) => s.transfer_id === st.transfer_id && s.id !== st.id,
            );
          const transactionPayload = {
            ...(pair && pair.currency !== st.currency
              ? { receivingAmount: Math.abs(pair.amount) }
              : {}),
            // If for some reason it's still past today (shouldn't be due to fast-forward), clamp to today?
            // But fast-forward handles < today. So here it must be === today.
            date: nextDate < today ? startOfDay(today).toISOString() : st.date,
            account: st.account,
            // The pair's account, not the saved payee: schedules made from a
            // detected transfer hold the bank's wording, and only an account
            // name posts both sides.
            vendor: (pair && pair.account) || st.vendor,
            category: st.category,
            sub_category: st.sub_category,
            amount: st.amount,
            currency: st.currency,
            remarks: st.remarks || "",
            is_scheduled_origin: true,
            user_id: st.user_id,
            recurrence_id: st.id,
            // A payee named like an account is a normal payment when the
            // schedule was saved that way.
            singleSided: st.single_sided === true,
          };

          postedBefore ??= new Set(
            (await dataProvider.getTransactions(ledgerId))
              .filter((t) => t.recurrence_id && t.is_scheduled_origin)
              .map((t) =>
                postKey(t.recurrence_id as string, parseStoredDate(t.date)),
              ),
          );
          const alreadyPosted =
            (!!st.transfer_id && postedTransfers.has(st.transfer_id)) ||
            postedBefore.has(postKey(st.id, nextDate)) ||
            (!!pair && postedBefore.has(postKey(pair.id, nextDate)));
          if (st.transfer_id) postedTransfers.add(st.transfer_id);
          if (!alreadyPosted) await addTransaction(transactionPayload);

          // 2. Advance Schedule
          const newNextDate = nextScheduleDate(
            nextDate,
            startRule(st, nextDate),
          );

          await moveOn(newNextDate);

          processedCount++;
        }
      }

      if (processedCount > 0) {
        triggerExport();
        await invalidateAllData();
        // toast.success(`Processed ${processedCount} scheduled transactions.`); // Requires toast import or notifying user
        // console.log(`Processed ${processedCount} scheduled transactions.`);
      }
    } finally {
      isProcessingSchedulesRef.current = false;
    }
  }, [
    scheduledTransactions,
    isLoadingScheduledTransactions,
    isLoadingAccounts,
    ledgerId,
    dataProvider,
    invalidateAllData,
    addTransaction,
    operationProgress,
    triggerExport,
  ]);

  const missedPayments = React.useMemo(
    () => findMissedPayments(scheduledTransactions, transactions),
    [scheduledTransactions, transactions],
  );
  const settleMissedPayments = React.useCallback(
    async (payments: MissedPayment[], add: boolean) => {
      await settleMissed(
        dataProvider,
        ledgerId,
        payments.map(({ schedule, day }) => ({
          scheduleId: schedule.id,
          day,
        })),
        add,
      );
      await invalidateAllData();
      triggerExport();
    },
    [dataProvider, ledgerId, invalidateAllData, triggerExport],
  );

  // Run on mount / data load, and when the app comes back to the front: a phone
  // keeps it open for days, and a due day that passes is never made up for.
  // Always after another device's changes are in (see `whenCaughtUp`).
  React.useEffect(() => {
    if (isLoadingScheduledTransactions) return;
    let isCurrent = true;
    const run = async () => {
      await continuitySync.whenCaughtUp();
      // Newer lists start a pass of their own.
      if (isCurrent) await processScheduledTransactions();
    };
    // On the next turn, so the sync that coming back starts is under way.
    const stopListening = onReturnToApp(() => setTimeout(run, 0));
    void run();
    return () => {
      isCurrent = false;
      stopListening();
    };
  }, [
    scheduledTransactions.length,
    isLoadingScheduledTransactions,
    processScheduledTransactions,
  ]);

  // Auth state listener removed as we are local-first/no-auth

  // Auto-switch currency if on default (USD) and no USD accounts exist
  const hasCheckedCurrencyRef = React.useRef(false);
  const { selectedCurrency, setCurrency } = useCurrency();

  React.useEffect(() => {
    if (
      isLoadingAccounts ||
      accounts.length === 0 ||
      hasCheckedCurrencyRef.current
    )
      return;

    if (selectedCurrency === "USD") {
      const accountCurrencies = new Set(
        accounts.map((a) => a.currency).filter(Boolean),
      );
      if (!accountCurrencies.has("USD") && accountCurrencies.size > 0) {
        // Find the most frequent currency or just the first one
        const firstCurrency = accounts[0].currency;
        if (firstCurrency && firstCurrency !== "USD") {
          // Log removed
          setCurrency(firstCurrency);
        }
      }
    }
    hasCheckedCurrencyRef.current = true;
  }, [accounts, isLoadingAccounts, selectedCurrency, setCurrency]);

  const allSubCategories = React.useMemo(() => {
    const subs = new Set<string>();
    // Add used sub-categories from transactions
    transactions.forEach((t) => {
      if (t.sub_category) subs.add(t.sub_category);
    });
    // Add defined sub-categories from DB
    subCategories.forEach((s) => subs.add(s.name));
    return Array.from(subs).sort((a, b) => a.localeCompare(b));
  }, [transactions, subCategories]);

  // Sync Categories/Sub-categories from transactions to DB tables if missing
  // This helps recover data after a partial import or manual edit that bypassed entity creation.
  React.useEffect(() => {
    if (
      isLoadingTransactions ||
      isLoadingCategories ||
      isLoadingSubCategories ||
      transactions.length === 0
    )
      return;

    const syncEntities = async () => {
      const userId = ledgerId;

      const uniqueCategories = new Set<string>();
      const uniqueSubCategories = new Map<string, Set<string>>(); // category -> subCategories

      for (const t of transactions) {
        if (t.category) {
          uniqueCategories.add(t.category);
          if (t.sub_category) {
            if (!uniqueSubCategories.has(t.category)) {
              uniqueSubCategories.set(t.category, new Set());
            }
            uniqueSubCategories.get(t.category)!.add(t.sub_category);
          }
        }
      }

      const categoryIdMap = new Map<string, string>();

      // 1. Ensure Categories
      for (const catName of uniqueCategories) {
        const catId = await dataProvider.ensureCategoryExists(catName, userId);
        if (catId) {
          categoryIdMap.set(catName, catId);
        }
      }

      // 2. Ensure SubCategories
      for (const [catName, subs] of uniqueSubCategories) {
        const catId = categoryIdMap.get(catName);
        if (catId) {
          for (const subName of subs) {
            await dataProvider.ensureSubCategoryExists(subName, catId, userId);
          }
        }
      }
    };

    const syncDoneKey = "last_entity_sync_count";
    const lastCount = parseInt(localStorage.getItem(syncDoneKey) || "0", 10);
    let isCurrent = true;
    if (transactions.length !== lastCount) {
      // Also a change the app makes by itself, so it waits for the sync too.
      void continuitySync.whenCaughtUp().then(async () => {
        if (!isCurrent) return;
        await syncEntities();
        localStorage.setItem(syncDoneKey, transactions.length.toString());
        // Transfer pairs are only suggested (Transactions > Detect Transfers),
        // never linked here: a purchase and its refund look like a transfer.
        refetchTransactions();
        refetchCategories();
        refetchSubCategories();
        refetchVendors();
        refetchAccounts();
      });
    }
    return () => {
      isCurrent = false;
    };
  }, [
    transactions,
    isLoadingTransactions,
    isLoadingCategories,
    isLoadingSubCategories,
    dataProvider,
    ledgerId,
    refetchCategories,
    refetchSubCategories,
    refetchTransactions,
    refetchVendors,
    refetchAccounts,
  ]);

  const filteredVendors = React.useMemo(() => {
    const hidden = hiddenEntityIds.get("vendor");
    if (!hidden || hidden.size === 0) return vendors;
    return vendors.filter((v) => !hidden.has(v.id));
  }, [vendors, hiddenEntityIds]);

  const filteredAccounts = React.useMemo(() => {
    const hidden = hiddenEntityIds.get("account");
    if (!hidden || hidden.size === 0) return accounts;
    return accounts.filter((a) => !hidden.has(a.id));
  }, [accounts, hiddenEntityIds]);

  const filteredCategories = React.useMemo(() => {
    const hidden = hiddenEntityIds.get("category");
    if (!hidden || hidden.size === 0) return categories;
    return categories.filter((c) => !hidden.has(c.id));
  }, [categories, hiddenEntityIds]);

  const value = React.useMemo(
    () => ({
      transactions,
      vendors: filteredVendors,
      accounts: filteredAccounts,
      categories: filteredCategories,
      accountCurrencyMap,
      allSubCategories,
      subCategories,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      deleteMultipleTransactions,
      clearAllTransactions,
      generateDiverseDemoData,
      processScheduledTransactions,
      missedPayments,
      settleMissedPayments,
      refetchVendors,
      refetchAccounts,
      refetchCategories,
      refetchSubCategories,
      invalidateAllData,
      refetchTransactions,
      operationProgress,
      setOperationProgress,
      isLoadingTransactions,
      isLoadingVendors,
      isLoadingAccounts,
      isLoadingCategories,
      isLoadingSubCategories,
      scheduledTransactions,
      isLoadingScheduledTransactions,
      refetchScheduledTransactions,
      addScheduledTransaction,
      updateScheduledTransaction,
      deleteScheduledTransaction,
      unlinkScheduledTransaction,
      deleteMultipleScheduledTransactions,
      findTransferSuggestions,
      linkTransferPairs,
      unlinkTransaction,
      linkTransactions,
      deleteBudget,
      deleteBudgets,
      deleteEntity,
      hiddenBudgetIds,
      cleanUpDuplicates,
    }),
    [
      transactions,
      filteredVendors,
      filteredAccounts,
      filteredCategories,
      subCategories,
      accountCurrencyMap,
      allSubCategories,
      refetchVendors,
      refetchAccounts,
      refetchCategories,
      refetchSubCategories,
      invalidateAllData,
      refetchTransactions,
      operationProgress,
      isLoadingTransactions,
      isLoadingVendors,
      isLoadingAccounts,
      isLoadingCategories,
      isLoadingSubCategories,
      scheduledTransactions,
      isLoadingScheduledTransactions,
      refetchScheduledTransactions,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      clearAllTransactions,
      generateDiverseDemoData,
      addScheduledTransaction,
      updateScheduledTransaction,
      deleteScheduledTransaction,
      deleteMultipleScheduledTransactions,
      findTransferSuggestions,
      linkTransferPairs,
      unlinkTransaction,
      linkTransactions,
      // dependencies added for exhaustive-deps
      deleteMultipleTransactions,
      processScheduledTransactions,
      missedPayments,
      settleMissedPayments,
      unlinkScheduledTransaction,
      deleteBudget,
      deleteBudgets,
      deleteEntity,
      hiddenBudgetIds,
      cleanUpDuplicates,
    ],
  );

  return (
    <TransactionsContext.Provider value={value}>
      {children}
    </TransactionsContext.Provider>
  );
};

/**
 * Hook to access the Transactions context.
 * Provides access to transaction data, metadata (accounts, vendors, categories),
 * and operations for managing them.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const useTransactions = () => {
  const context = React.useContext(TransactionsContext);
  if (context === undefined) {
    throw new Error(
      "useTransactions must be used within a TransactionsProvider",
    );
  }
  return context;
};
