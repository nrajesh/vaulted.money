import { slugify } from "@/lib/utils";
import * as React from "react";
import {
  ConversationalSearchInput,
  type SearchUpdateOptions,
} from "@/components/ui/ConversationalSearchInput";
import {
  ActiveFilterChips,
  type ActiveFilters,
} from "@/components/filters/ActiveFiltersDisplay";
import { PhoneFilters } from "@/components/filters/PhoneFilters";
import { useTransactions } from "@/contexts/TransactionsContext";
import { buildSearchEntities } from "@/utils/searchInterpretation";
import type { ParsedFilterState } from "@/utils/searchParser";

/** The filter state this box writes to: the global one or a page's own. */
export interface TransactionSearchFilters extends ActiveFilters {
  excludeTransfers: boolean;
  setExcludeTransfers: (exclude: boolean) => void;
  setRawSearchQuery: (query: string) => void;
}

interface Props {
  filters: TransactionSearchFilters;
  placeholder?: string;
  /** A control that sits in the search row, after the box (e.g. Reset). */
  trailing?: React.ReactNode;
  /**
   * A second row under the box, from 640px, shared with the applied-filter
   * chips: `leading` (the "Exclude transfers" switch) on the left, the chips
   * in the middle, `end` (layout toggle, Reset) on the right. Without it the
   * chips sit in the search row, before `trailing`.
   */
  toolbar?: { leading: React.ReactNode; end: React.ReactNode };
  /** What Reset does on this screen; the phone Filters sheet offers it. */
  onReset: () => void;
  /** False where the screen has no "Exclude transfers" switch. */
  showExcludeTransfers?: boolean;
}

/**
 * The one search box for transactions, used by every screen that filters them
 * (transactions, analytics, dashboard, reports, scheduled): the same parser,
 * the same "Understood as" suggestions and the same chips for what is applied.
 */
export const TransactionSearchBox = ({
  filters,
  placeholder,
  trailing,
  toolbar,
  onReset,
  showExcludeTransfers = true,
}: Props) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const { categories, subCategories, accounts, vendors, transactions } =
    useTransactions();

  const handleUpdate = (
    update: Partial<ParsedFilterState>,
    options: SearchUpdateOptions = {},
  ) => {
    if (update.isAllTime) {
      filters.setDateRange(undefined);
    } else if (update.dateRange !== undefined) {
      filters.setDateRange(update.dateRange);
    }

    // Picking an entity adds to what is already selected.
    const merge = (current: string[] | undefined, added: string[]) =>
      Array.from(new Set([...(current ?? []), ...added]));

    if (update.selectedCategories) {
      const next = merge(filters.selectedCategories, update.selectedCategories);
      filters.setSelectedCategories(next);
      // Asking for transfers means the "exclude transfers" switch must not hide them.
      if (next.some((slug) => slug.toLowerCase().includes("transfer"))) {
        filters.setExcludeTransfers(false);
      }
    }
    if (update.selectedSubCategories) {
      filters.setSelectedSubCategories(
        merge(filters.selectedSubCategories, update.selectedSubCategories),
      );
    }
    if (update.selectedAccounts !== undefined) {
      filters.setSelectedAccounts(
        options.replaceAccounts
          ? Array.from(new Set(update.selectedAccounts))
          : merge(filters.selectedAccounts, update.selectedAccounts),
      );
    }
    if (update.selectedVendors) {
      filters.setSelectedVendors(
        merge(filters.selectedVendors, update.selectedVendors),
      );
    }

    if (update.minAmount !== undefined) filters.setMinAmount(update.minAmount);
    if (update.maxAmount !== undefined) filters.setMaxAmount(update.maxAmount);
    if (update.limit !== undefined) filters.setLimit(update.limit);
    if (update.sortOrder !== undefined) filters.setSortOrder(update.sortOrder);
    if (update.transactionType) {
      filters.setTransactionType(update.transactionType);
    }

    if (update.searchTerm !== undefined) {
      if (update.searchTerm.toLowerCase().includes("all time")) {
        filters.setDateRange(undefined);
      }
      filters.setSearchTerm(update.searchTerm);
      filters.setRawSearchQuery(update.searchTerm);
    }
  };

  // One list of names, built the way the API builds it, and stable between
  // renders because the search box memoises its parse on it. Vendors seen on
  // transactions make a payee typed a moment ago findable before it is saved.
  const entities = React.useMemo(
    () =>
      buildSearchEntities({
        accounts,
        categories,
        subCategories: subCategories ?? [],
        vendors,
        extraVendorNames: transactions.map((t) => t.vendor).filter(Boolean),
      }),
    [accounts, categories, subCategories, vendors, transactions],
  );

  // Suggestions name the pair, one for each category that has the name.
  const categoryPairs = React.useMemo(
    () =>
      (subCategories ?? []).flatMap((s) => {
        const parent = categories.find((c) => c.id === s.category_id);
        return [
          {
            name: s.name,
            slug: slugify(s.name),
            ...(parent && {
              parent: { name: parent.name, slug: slugify(parent.name) },
            }),
          },
        ];
      }),
    [categories, subCategories],
  );

  const searchInput = (
    <ConversationalSearchInput
      onUpdate={handleUpdate}
      placeholder={placeholder}
      categories={entities.categories}
      subCategories={categoryPairs}
      accounts={entities.accounts}
      vendors={entities.vendors}
    />
  );

  // The chips leave the page for the Filters sheet on phones; from 640px they
  // share a row with the controls instead of taking one of their own. When the
  // last chip is removed, focus goes back to the search box.
  const chips = (
    <ActiveFilterChips
      filters={filters}
      focusWhenEmpty={() =>
        containerRef.current?.querySelector<HTMLElement>('[role="combobox"]')
      }
    />
  );

  return (
    <div ref={containerRef} className={toolbar ? "w-full space-y-2" : "w-full"}>
      <div data-search-row="" className="flex items-center gap-2">
        <div className="min-w-0 flex-1">{searchInput}</div>
        {/* Without a toolbar row the chips sit here, after the box, and take
            at most 45% of the row so the box keeps its room. */}
        {!toolbar && (
          <div className="hidden min-w-0 sm:block sm:max-w-[45%]">{chips}</div>
        )}
        {/* Wide screens keep the page's own control (Scheduled transactions' Reset);
            phones have Reset in the Filters sheet. */}
        {trailing && <div className="hidden sm:block">{trailing}</div>}
        <PhoneFilters
          filters={filters}
          onReset={onReset}
          showExcludeTransfers={showExcludeTransfers}
        />
      </div>
      {toolbar && (
        <div
          data-filter-toolbar=""
          className="hidden flex-wrap items-center gap-x-3 gap-y-1 px-1 sm:flex"
        >
          <div className="shrink-0">{toolbar.leading}</div>
          <div className="min-w-0 flex-1 basis-48">{chips}</div>
          <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-1">
            {toolbar.end}
          </div>
        </div>
      )}
    </div>
  );
};
