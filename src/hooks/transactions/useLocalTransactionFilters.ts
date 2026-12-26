import React from "react";
import { DateRange } from "react-day-picker";
import { PAGE_FILTERS_PREFIX, reviveDateRange } from "@/utils/filterStorage";

// Duplicate of the context interface but for local use
export interface LocalFilterState {
  searchTerm: string;
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
  selectedAccounts: string[];
  setSelectedAccounts: React.Dispatch<React.SetStateAction<string[]>>;
  selectedCategories: string[];
  setSelectedCategories: React.Dispatch<React.SetStateAction<string[]>>;
  selectedSubCategories: string[];
  setSelectedSubCategories: React.Dispatch<React.SetStateAction<string[]>>;
  selectedVendors: string[];
  setSelectedVendors: React.Dispatch<React.SetStateAction<string[]>>;
  dateRange: DateRange | undefined;
  setDateRange: React.Dispatch<React.SetStateAction<DateRange | undefined>>;
  excludeTransfers: boolean;
  setExcludeTransfers: React.Dispatch<React.SetStateAction<boolean>>;
  minAmount: number | undefined;
  setMinAmount: React.Dispatch<React.SetStateAction<number | undefined>>;
  maxAmount: number | undefined;
  setMaxAmount: React.Dispatch<React.SetStateAction<number | undefined>>;
  limit: number | undefined;
  setLimit: React.Dispatch<React.SetStateAction<number | undefined>>;
  sortOrder: "largest" | "smallest" | undefined;
  setSortOrder: React.Dispatch<
    React.SetStateAction<"largest" | "smallest" | undefined>
  >;
  transactionType: "income" | "expense" | undefined;
  setTransactionType: React.Dispatch<
    React.SetStateAction<"income" | "expense" | undefined>
  >;
  rawSearchQuery: string;
  setRawSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  handleResetFilters: () => void;
}

type SavedPageFilters = Partial<
  Omit<
    LocalFilterState,
    "dateRange" | "handleResetFilters" | `set${string}`
  > & { dateRange: unknown }
>;

const loadPageFilters = (storageKey?: string): SavedPageFilters => {
  if (!storageKey || typeof window === "undefined") return {};
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) return JSON.parse(saved) as SavedPageFilters;
  } catch (error) {
    console.error(`Failed to load ${storageKey}`, error);
  }
  return {};
};

/**
 * A screen's own filter set, apart from the shared one (Scheduled transactions filters
 * future transactions, not past ones). Pass `savedAs` to keep it when the user
 * leaves the screen and comes back: it is saved in localStorage and cleared,
 * like the shared filters, when another ledger opens (see FilterProvider).
 */
export const useLocalTransactionFilters = (
  savedAs?: string,
): LocalFilterState => {
  const storageKey = savedAs ? `${PAGE_FILTERS_PREFIX}${savedAs}` : undefined;
  const [saved] = React.useState(() => loadPageFilters(storageKey));

  const [searchTerm, setSearchTerm] = React.useState(saved.searchTerm ?? "");
  const [rawSearchQuery, setRawSearchQuery] = React.useState(
    saved.rawSearchQuery ?? "",
  );
  const [selectedAccounts, setSelectedAccounts] = React.useState<string[]>(
    saved.selectedAccounts ?? [],
  );
  const [selectedCategories, setSelectedCategories] = React.useState<string[]>(
    saved.selectedCategories ?? [],
  );
  const [selectedSubCategories, setSelectedSubCategories] = React.useState<
    string[]
  >(saved.selectedSubCategories ?? []);
  const [selectedVendors, setSelectedVendors] = React.useState<string[]>(
    saved.selectedVendors ?? [],
  );
  // No range by default: the page shows whatever its look-ahead covers.
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(
    "dateRange" in saved
      ? reviveDateRange(saved.dateRange)
      : { from: undefined, to: undefined },
  );
  const [excludeTransfers, setExcludeTransfers] = React.useState(
    saved.excludeTransfers ?? false,
  );
  const [minAmount, setMinAmount] = React.useState<number | undefined>(
    saved.minAmount,
  );
  const [maxAmount, setMaxAmount] = React.useState<number | undefined>(
    saved.maxAmount,
  );
  const [limit, setLimit] = React.useState<number | undefined>(saved.limit);
  const [sortOrder, setSortOrder] = React.useState<
    "largest" | "smallest" | undefined
  >(saved.sortOrder);

  const [transactionType, setTransactionType] = React.useState<
    "income" | "expense" | undefined
  >(saved.transactionType);

  React.useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          searchTerm,
          rawSearchQuery,
          selectedAccounts,
          selectedCategories,
          selectedSubCategories,
          selectedVendors,
          dateRange: dateRange ?? null,
          excludeTransfers,
          minAmount,
          maxAmount,
          limit,
          sortOrder,
          transactionType,
        }),
      );
    } catch (error) {
      console.error(`Failed to save ${storageKey}`, error);
    }
  }, [
    storageKey,
    searchTerm,
    rawSearchQuery,
    selectedAccounts,
    selectedCategories,
    selectedSubCategories,
    selectedVendors,
    dateRange,
    excludeTransfers,
    minAmount,
    maxAmount,
    limit,
    sortOrder,
    transactionType,
  ]);

  const handleResetFilters = React.useCallback(() => {
    setSearchTerm("");
    setRawSearchQuery("");
    setSelectedAccounts([]);
    setSelectedCategories([]);
    setSelectedSubCategories([]);
    setSelectedVendors([]);
    setDateRange(undefined);
    setExcludeTransfers(false);
    setMinAmount(undefined);
    setMaxAmount(undefined);
    setLimit(undefined);
    setSortOrder(undefined);
    setTransactionType(undefined);
  }, []);

  return {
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
    transactionType,
    setTransactionType,
    rawSearchQuery,
    setRawSearchQuery,
    handleResetFilters,
  };
};
