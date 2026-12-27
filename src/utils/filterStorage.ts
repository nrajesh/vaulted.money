import type { DateRange } from "react-day-picker";

/**
 * localStorage key that records which ledger the saved search and filters
 * belong to. When another ledger opens, FilterProvider clears them.
 */
export const FILTER_LEDGER_KEY = "filter_ledgerId";

/** Set by Reset: no account is picked on purpose, so none is picked for them. */
export const ACCOUNTS_CLEARED_KEY = "filter_accountsCleared";

/** Screens with their own filter set (Scheduled transactions) save it under this prefix. */
export const PAGE_FILTERS_PREFIX = "filter_page_";

/** Dates come back from JSON as strings; turn them into dates again. */
export const reviveDateRange = (saved: unknown): DateRange | undefined => {
  if (!saved || typeof saved !== "object") return undefined;
  const { from, to } = saved as { from?: string; to?: string };
  return {
    from: from ? new Date(from) : undefined,
    to: to ? new Date(to) : undefined,
  };
};
