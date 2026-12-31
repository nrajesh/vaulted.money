import React from "react";
import { useFilter } from "@/contexts/FilterContext";
import { ACCOUNTS_CLEARED_KEY } from "@/utils/filterStorage";

export const useTransactionFilters = () => {
  const {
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
    isReference,
    startReference,
    leaveReference,
    forgetReference,
  } = useFilter();

  const handleClearAllFilters = React.useCallback(() => {
    setSearchTerm("");
    setRawSearchQuery("");
    // Reset means no filter at all: every account, all time.
    setSelectedAccounts([]);
    localStorage.setItem(ACCOUNTS_CLEARED_KEY, "true");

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
    forgetReference();
  }, [
    setSearchTerm,
    setRawSearchQuery,
    setSelectedAccounts,
    setSelectedCategories,
    setSelectedSubCategories,
    setSelectedVendors,
    setDateRange,
    setExcludeTransfers,
    setMinAmount,
    setMaxAmount,
    setLimit,
    setSortOrder,
    setTransactionType,
    forgetReference,
  ]);

  const handleResetFilters = handleClearAllFilters;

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
    rawSearchQuery,
    setRawSearchQuery,
    handleResetFilters,
    handleClearAllFilters,
    transactionType,
    setTransactionType,
    isReference,
    startReference,
    leaveReference,
  };
};
