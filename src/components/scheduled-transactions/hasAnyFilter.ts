import type { LocalFilterState } from "@/hooks/transactions/useLocalTransactionFilters";

/** True when any filter is set, so Reset has something to clear. */
export const hasAnyFilter = (filters: LocalFilterState) =>
  filters.searchTerm.trim() !== "" ||
  filters.rawSearchQuery.trim() !== "" ||
  filters.selectedAccounts.length > 0 ||
  filters.selectedCategories.length > 0 ||
  filters.selectedSubCategories.length > 0 ||
  filters.selectedVendors.length > 0 ||
  // An empty range ({}) is the default, not a filter.
  Boolean(filters.dateRange?.from || filters.dateRange?.to) ||
  filters.excludeTransfers ||
  filters.minAmount !== undefined ||
  filters.maxAmount !== undefined ||
  filters.limit !== undefined ||
  filters.sortOrder !== undefined ||
  filters.transactionType !== undefined;
