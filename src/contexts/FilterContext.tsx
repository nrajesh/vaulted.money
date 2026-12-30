import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  Dispatch,
  SetStateAction,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from "react";
import { DateRange } from "react-day-picker";
import { endOfMonth, startOfMonth } from "date-fns";
import { useLedger } from "@/contexts/LedgerContext";
import {
  FILTER_LEDGER_KEY,
  PAGE_FILTERS_PREFIX,
  reviveDateRange,
  ACCOUNTS_CLEARED_KEY,
} from "@/utils/filterStorage";

interface FilterContextType {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedAccounts: string[];
  setSelectedAccounts: Dispatch<SetStateAction<string[]>>;
  selectedCategories: string[];
  setSelectedCategories: (categories: string[]) => void;
  selectedSubCategories: string[];
  setSelectedSubCategories: (subCategories: string[]) => void;
  selectedVendors: string[];
  setSelectedVendors: Dispatch<SetStateAction<string[]>>;
  dateRange: DateRange | undefined;
  setDateRange: (range: DateRange | undefined) => void;
  excludeTransfers: boolean;
  setExcludeTransfers: (exclude: boolean) => void;
  minAmount: number | undefined;
  setMinAmount: (amount: number | undefined) => void;
  maxAmount: number | undefined;
  setMaxAmount: (amount: number | undefined) => void;
  limit: number | undefined;
  setLimit: (limit: number | undefined) => void;
  sortOrder: "largest" | "smallest" | undefined;
  setSortOrder: (order: "largest" | "smallest" | undefined) => void;
  rawSearchQuery: string;
  setRawSearchQuery: (query: string) => void;
  transactionType: "income" | "expense" | undefined;
  setTransactionType: (type: "income" | "expense" | undefined) => void;
  /** Something tapped elsewhere (a budget, an account) set the filters. */
  isReference: boolean;
  /** Keeps the filters as they are now, just before a tap changes them. */
  startReference: () => void;
  /** Puts back the filters from before the tap. */
  leaveReference: () => void;
  /** Drops them: the filters shown are the ones to keep. */
  forgetReference: () => void;
}

/** Every filter at one moment. */
type FilterSnapshot = Pick<
  FilterContextType,
  | "searchTerm"
  | "rawSearchQuery"
  | "selectedAccounts"
  | "selectedCategories"
  | "selectedSubCategories"
  | "selectedVendors"
  | "excludeTransfers"
  | "minAmount"
  | "maxAmount"
  | "limit"
  | "sortOrder"
  | "transactionType"
> & { dateRange: DateRange | null };

/**
 * The search and filters belong to one ledger. Every screen with the search
 * box (Overview, Transactions, Charts, Reports) reads this one copy, so moving
 * between screens keeps them. They are saved in localStorage so a reload or a
 * restart keeps them too, together with the id of the ledger they belong to;
 * when another ledger opens they are cleared, so one ledger's accounts,
 * amounts or search never hide another ledger's transactions.
 *
 * They are deliberately not part of backups or exports: a backup is the
 * user's data, and restoring one with a filter applied would hide
 * transactions without saying so.
 */
const STORAGE_KEYS = {
  searchTerm: "filter_searchTerm",
  rawSearchQuery: "filter_rawSearchQuery",
  selectedAccounts: "filter_selectedAccounts",
  selectedCategories: "filter_selectedCategories",
  selectedSubCategories: "filter_selectedSubCategories",
  selectedVendors: "filter_selectedVendors",
  dateRange: "filter_dateRange",
  excludeTransfers: "filter_excludeTransfers",
  minAmount: "filter_minAmount",
  maxAmount: "filter_maxAmount",
  limit: "filter_limit",
  sortOrder: "filter_sortOrder",
  transactionType: "filter_transactionType",
  beforeReference: "filter_beforeReference",
} as const;

const currentMonth = (): DateRange => ({
  from: startOfMonth(new Date()),
  to: endOfMonth(new Date()),
});

const readSaved = (key: string): unknown => {
  if (typeof window === "undefined") return undefined;
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) return JSON.parse(saved);
  } catch (error) {
    console.error(`Failed to load ${key}`, error);
  }
  return undefined;
};

const writeSaved = (key: string, value: unknown) => {
  try {
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to save ${key}`, error);
  }
};

/** A filter value kept in state and saved to localStorage whenever it changes. */
function useSavedFilter<T>(
  key: string,
  fallback: T,
  revive: (saved: unknown) => T = (saved) => saved as T,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const saved = readSaved(key);
    return saved === undefined ? fallback : revive(saved);
  });
  useEffect(() => {
    writeSaved(key, value);
  }, [key, value]);
  return [value, setValue];
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export const FilterProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { activeLedger } = useLedger();
  const activeLedgerId = activeLedger?.id;

  const [searchTerm, setSearchTerm] = useSavedFilter(
    STORAGE_KEYS.searchTerm,
    "",
  );
  const [rawSearchQuery, setRawSearchQuery] = useSavedFilter(
    STORAGE_KEYS.rawSearchQuery,
    "",
  );
  const [selectedAccounts, setSelectedAccounts] = useSavedFilter<string[]>(
    STORAGE_KEYS.selectedAccounts,
    [],
  );
  const [selectedCategories, setSelectedCategories] = useSavedFilter<string[]>(
    STORAGE_KEYS.selectedCategories,
    [],
  );
  const [selectedSubCategories, setSelectedSubCategories] = useSavedFilter<
    string[]
  >(STORAGE_KEYS.selectedSubCategories, []);
  const [selectedVendors, setSelectedVendors] = useSavedFilter<string[]>(
    STORAGE_KEYS.selectedVendors,
    [],
  );
  // "All time" (no range) is saved as null, so a reload keeps it instead of
  // falling back to this month.
  const [savedDateRange, setSavedDateRange] = useSavedFilter<DateRange | null>(
    STORAGE_KEYS.dateRange,
    currentMonth(),
    (saved) => reviveDateRange(saved) ?? null,
  );
  const [excludeTransfers, setExcludeTransfers] = useSavedFilter(
    STORAGE_KEYS.excludeTransfers,
    false,
  );
  const [minAmount, setMinAmount] = useSavedFilter<number | undefined>(
    STORAGE_KEYS.minAmount,
    undefined,
  );
  const [maxAmount, setMaxAmount] = useSavedFilter<number | undefined>(
    STORAGE_KEYS.maxAmount,
    undefined,
  );
  const [limit, setLimit] = useSavedFilter<number | undefined>(
    STORAGE_KEYS.limit,
    undefined,
  );
  const [sortOrder, setSortOrder] = useSavedFilter<
    "largest" | "smallest" | undefined
  >(STORAGE_KEYS.sortOrder, undefined);
  const [transactionType, setTransactionType] = useSavedFilter<
    "income" | "expense" | undefined
  >(STORAGE_KEYS.transactionType, undefined);

  const dateRange = savedDateRange ?? undefined;
  const setDateRange = useCallback(
    (range: DateRange | undefined) => setSavedDateRange(range ?? null),
    [setSavedDateRange],
  );

  const [beforeReference, setBeforeReference] =
    useSavedFilter<FilterSnapshot | null>(
      STORAGE_KEYS.beforeReference,
      null,
      (saved) => {
        const kept = saved as FilterSnapshot | null;
        return (
          kept && {
            ...kept,
            dateRange: reviveDateRange(kept.dateRange) ?? null,
          }
        );
      },
    );

  const current: FilterSnapshot = {
    searchTerm,
    rawSearchQuery,
    selectedAccounts,
    selectedCategories,
    selectedSubCategories,
    selectedVendors,
    dateRange: savedDateRange,
    excludeTransfers,
    minAmount,
    maxAmount,
    limit,
    sortOrder,
    transactionType,
  };
  const latest = useRef({ current, beforeReference });
  // What the last tap set the filters to, and whether that is still to come.
  const applied = useRef<string | null>(null);
  const applying = useRef(false);
  const signature = JSON.stringify(current);
  useEffect(() => {
    latest.current = { current, beforeReference };
  });
  useEffect(() => {
    if (!applying.current) return;
    applying.current = false;
    applied.current = signature;
  }, [signature]);

  const startReference = useCallback(() => {
    const { current: now, beforeReference: kept } = latest.current;
    applying.current = true;
    // A second tap, with the filters still as the first one set them, goes
    // back to the filters from before both.
    if (kept && applied.current === JSON.stringify(now)) return;
    setBeforeReference(now);
  }, [setBeforeReference]);

  const forgetReference = useCallback(
    () => setBeforeReference(null),
    [setBeforeReference],
  );

  const leaveReference = useCallback(() => {
    const kept = latest.current.beforeReference;
    if (!kept) return;
    setSearchTerm(kept.searchTerm);
    setRawSearchQuery(kept.rawSearchQuery);
    setSelectedAccounts(kept.selectedAccounts);
    setSelectedCategories(kept.selectedCategories);
    setSelectedSubCategories(kept.selectedSubCategories);
    setSelectedVendors(kept.selectedVendors);
    setSavedDateRange(kept.dateRange);
    setExcludeTransfers(kept.excludeTransfers);
    setMinAmount(kept.minAmount);
    setMaxAmount(kept.maxAmount);
    setLimit(kept.limit);
    setSortOrder(kept.sortOrder);
    setTransactionType(kept.transactionType);
    setBeforeReference(null);
  }, [
    setSearchTerm,
    setRawSearchQuery,
    setSelectedAccounts,
    setSelectedCategories,
    setSelectedSubCategories,
    setSelectedVendors,
    setSavedDateRange,
    setExcludeTransfers,
    setMinAmount,
    setMaxAmount,
    setLimit,
    setSortOrder,
    setTransactionType,
    setBeforeReference,
  ]);

  const clearForNewLedger = useCallback(() => {
    setBeforeReference(null);
    setSearchTerm("");
    setRawSearchQuery("");
    setSelectedAccounts([]);
    setSelectedCategories([]);
    setSelectedSubCategories([]);
    setSelectedVendors([]);
    setSavedDateRange(currentMonth());
    localStorage.removeItem(ACCOUNTS_CLEARED_KEY);
    setExcludeTransfers(false);
    setMinAmount(undefined);
    setMaxAmount(undefined);
    setLimit(undefined);
    setSortOrder(undefined);
    setTransactionType(undefined);
    try {
      Object.keys(localStorage)
        .filter((key) => key.startsWith(PAGE_FILTERS_PREFIX))
        .forEach((key) => localStorage.removeItem(key));
    } catch (error) {
      console.error("Failed to clear page filters", error);
    }
  }, [
    setSearchTerm,
    setRawSearchQuery,
    setSelectedAccounts,
    setSelectedCategories,
    setSelectedSubCategories,
    setSelectedVendors,
    setSavedDateRange,
    setExcludeTransfers,
    setMinAmount,
    setMaxAmount,
    setLimit,
    setSortOrder,
    setTransactionType,
    setBeforeReference,
  ]);

  // Compare with the ledger the saved filters belong to, not with the ledger
  // of the previous render: after a reload the ledger goes from none to its
  // id, and that must keep the filters. The desktop and phone apps switch
  // ledgers without a reload, so this also clears what is in memory.
  useEffect(() => {
    if (!activeLedgerId) return;
    let owner: string | null = null;
    try {
      owner = localStorage.getItem(FILTER_LEDGER_KEY);
      localStorage.setItem(FILTER_LEDGER_KEY, activeLedgerId);
    } catch (error) {
      console.error("Failed to record the filters' ledger", error);
    }
    // No owner yet means filters saved before they were tied to a ledger; they
    // may be another ledger's, so they are cleared too (once, on upgrade).
    if (owner !== activeLedgerId) clearForNewLedger();
  }, [activeLedgerId, clearForNewLedger]);

  const contextValue = useMemo(
    () => ({
      searchTerm,
      setSearchTerm,
      selectedAccounts,
      setSelectedAccounts,
      selectedCategories,
      setSelectedCategories,
      selectedSubCategories,
      setSelectedSubCategories,
      selectedVendors,
      setSelectedVendors,
      dateRange,
      setDateRange,
      excludeTransfers,
      setExcludeTransfers,
      minAmount,
      setMinAmount,
      maxAmount,
      setMaxAmount,
      limit,
      setLimit,
      sortOrder,
      setSortOrder,
      rawSearchQuery,
      setRawSearchQuery,
      transactionType,
      setTransactionType,
      isReference: beforeReference !== null,
      startReference,
      leaveReference,
      forgetReference,
    }),
    [
      searchTerm,
      setSearchTerm,
      selectedAccounts,
      setSelectedAccounts,
      selectedCategories,
      setSelectedCategories,
      selectedSubCategories,
      setSelectedSubCategories,
      selectedVendors,
      setSelectedVendors,
      dateRange,
      setDateRange,
      excludeTransfers,
      setExcludeTransfers,
      minAmount,
      setMinAmount,
      maxAmount,
      setMaxAmount,
      limit,
      setLimit,
      sortOrder,
      setSortOrder,
      rawSearchQuery,
      setRawSearchQuery,
      transactionType,
      setTransactionType,
      beforeReference,
      startReference,
      leaveReference,
      forgetReference,
    ],
  );

  return (
    <FilterContext.Provider value={contextValue}>
      {children}
    </FilterContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useFilter = () => {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error("useFilter must be used within a FilterProvider");
  }
  return context;
};
