import * as React from "react";
import { useTransactions } from "@/contexts/TransactionsContext";
import { cn, slugify } from "@/lib/utils";
import { formatDisplayDate } from "@/utils/dateFormat";
import type { DateRange } from "react-day-picker";
import { useTranslation } from "react-i18next";

import { badgeVariants } from "@/components/ui/badge";
import { X } from "lucide-react";
import { isOpenRangeStart } from "@/utils/searchParser";

/** The filter state the chips read and clear, shared by every search screen. */
export interface ActiveFilters {
  dateRange: DateRange | undefined;
  setDateRange: (range: DateRange | undefined) => void;
  selectedAccounts: string[];
  setSelectedAccounts: (slugs: string[]) => void;
  selectedCategories: string[];
  setSelectedCategories: (slugs: string[]) => void;
  selectedSubCategories: string[];
  setSelectedSubCategories: (slugs: string[]) => void;
  selectedVendors: string[];
  setSelectedVendors: (slugs: string[]) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  minAmount: number | undefined;
  setMinAmount: (amount: number | undefined) => void;
  maxAmount: number | undefined;
  setMaxAmount: (amount: number | undefined) => void;
  transactionType: "income" | "expense" | undefined;
  setTransactionType: (type: "income" | "expense" | undefined) => void;
  limit: number | undefined;
  setLimit: (limit: number | undefined) => void;
  sortOrder: "largest" | "smallest" | undefined;
  setSortOrder: (order: "largest" | "smallest" | undefined) => void;
}

export const ActiveFilterChips = ({ filters }: { filters: ActiveFilters }) => {
  const { t, i18n } = useTranslation();
  const {
    dateRange,
    setDateRange,
    selectedAccounts,
    setSelectedAccounts,
    selectedCategories,
    setSelectedCategories,
    selectedSubCategories,
    setSelectedSubCategories,
    selectedVendors,
    setSelectedVendors,
    searchTerm,
    setSearchTerm,
    minAmount,
    setMinAmount,
    maxAmount,
    setMaxAmount,
    transactionType,
    setTransactionType,
    limit,
    setLimit,
    sortOrder,
    setSortOrder,
  } = filters;
  const { accounts, categories, vendors } = useTransactions();

  const chips: React.ReactNode[] = [];

  // Removing a chip deletes the button that had focus, which dropped the
  // keyboard user to the top of the page. Remember where it was, and once the
  // list has re-rendered focus the chip that took its place (the last one if it
  // was the last), or the search box when no chips are left.
  const groupRef = React.useRef<HTMLDivElement>(null);
  const focusAfterRemoval = React.useRef<number | null>(null);
  React.useEffect(() => {
    const index = focusAfterRemoval.current;
    if (index === null) return;
    focusAfterRemoval.current = null;
    const group = groupRef.current;
    if (!group) return;
    const remaining = group.querySelectorAll<HTMLElement>("[data-filter-chip]");
    if (remaining.length > 0) {
      remaining[Math.min(index, remaining.length - 1)].focus();
    } else {
      group.parentElement
        ?.querySelector<HTMLElement>('[role="combobox"]')
        ?.focus();
    }
  });

  const handleChipClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>, onRemove: () => void) => {
      const chipButtons =
        groupRef.current?.querySelectorAll("[data-filter-chip]");
      focusAfterRemoval.current = chipButtons
        ? Array.from(chipButtons).indexOf(event.currentTarget)
        : null;
      onRemove();
    },
    [],
  );

  // Helper for consistency
  // A chip is a button so the keyboard can reach it; it is 44px tall on phones.
  const renderChip = (label: string, onRemove: () => void, key: string) => (
    <button
      type="button"
      key={key}
      data-filter-chip=""
      onClick={(event) => handleChipClick(event, onRemove)}
      aria-label={t("a11y.filters.remove", {
        label,
        defaultValue: "Remove filter: {{label}}",
      })}
      className={cn(
        badgeVariants({ variant: "secondary" }),
        "min-h-11 max-w-full min-w-0 shrink-0 cursor-pointer gap-1 whitespace-nowrap sm:min-h-0 sm:shrink",
      )}
    >
      <span className="min-w-0 truncate">{label}</span>
      <X className="h-3 w-3 shrink-0" aria-hidden="true" />
    </button>
  );

  // Date Range
  if (dateRange?.from) {
    const toDate = dateRange.to || dateRange.from;
    const fromStr = formatDisplayDate(dateRange.from, i18n.language);
    const toStr = formatDisplayDate(toDate, i18n.language); // Fallback to from if to is undefined
    const label = isOpenRangeStart(dateRange.from)
      ? t("filters.active.dateUntil", {
          date: toStr,
          defaultValue: `Date: until ${toStr}`,
        })
      : fromStr === toStr
        ? t("filters.active.dateSingle", {
            date: fromStr,
            defaultValue: `Date: ${fromStr}`,
          })
        : t("filters.active.dateRange", {
            from: fromStr,
            to: toStr,
            defaultValue: `Date: ${fromStr} - ${toStr}`,
          });
    chips.push(renderChip(label, () => setDateRange(undefined), "date-chip"));
  }

  // Accounts
  selectedAccounts.forEach((slug) => {
    const acc = accounts.find((a) => slugify(a.name) === slug);
    const name = acc
      ? acc.name
      : slug === "__no_match__"
        ? t("filters.active.noMatch", { defaultValue: "No match" })
        : slug;
    chips.push(
      renderChip(
        t("filters.active.account", {
          name,
          defaultValue: `Account: ${name}`,
        }),
        () => {
          setSelectedAccounts(selectedAccounts.filter((s) => s !== slug));
        },
        `acc-${slug}`,
      ),
    );
  });

  // Categories
  selectedCategories.forEach((slug) => {
    const cat = categories.find((c) => slugify(c.name) === slug);
    const name = cat ? cat.name : slug;
    chips.push(
      renderChip(
        t("filters.active.category", {
          name,
          defaultValue: `Category: ${name}`,
        }),
        () => {
          setSelectedCategories(selectedCategories.filter((s) => s !== slug));
        },
        `cat-${slug}`,
      ),
    );
  });

  // Sub-Categories
  selectedSubCategories.forEach((slug) => {
    const name = slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    chips.push(
      renderChip(
        t("filters.active.subCategory", {
          name,
          defaultValue: `Sub: ${name}`,
        }),
        () => {
          setSelectedSubCategories(
            selectedSubCategories.filter((s) => s !== slug),
          );
        },
        `sub-${slug}`,
      ),
    );
  });

  // Vendors
  selectedVendors.forEach((slug) => {
    const vendor = vendors.find((v) => slugify(v.name) === slug);
    const name = vendor ? vendor.name : slug;
    chips.push(
      renderChip(
        t("filters.active.vendor", {
          name,
          defaultValue: `Payee: ${name}`,
        }),
        () => {
          setSelectedVendors(selectedVendors.filter((s) => s !== slug));
        },
        `vendor-${slug}`,
      ),
    );
  });

  // Amount, income/expense and top-N: what "over 50", "expenses" and
  // "top 5" turn into, shown so they can be seen and removed like the rest.
  const formatAmount = (value: number) =>
    new Intl.NumberFormat(i18n.language).format(value);
  if (minAmount !== undefined || maxAmount !== undefined) {
    const label =
      minAmount !== undefined && minAmount === maxAmount
        ? t("filters.active.amountExact", {
            amount: formatAmount(minAmount),
            defaultValue: "Amount: {{amount}}",
          })
        : minAmount !== undefined && maxAmount !== undefined
          ? t("filters.active.amountBetween", {
              min: formatAmount(minAmount),
              max: formatAmount(maxAmount),
              defaultValue: "Amount: {{min}} to {{max}}",
            })
          : minAmount !== undefined
            ? t("filters.active.amountOver", {
                amount: formatAmount(minAmount),
                defaultValue: "Over {{amount}}",
              })
            : t("filters.active.amountUnder", {
                amount: formatAmount(maxAmount!),
                defaultValue: "Under {{amount}}",
              });
    chips.push(
      renderChip(
        label,
        () => {
          setMinAmount(undefined);
          setMaxAmount(undefined);
        },
        "amount-chip",
      ),
    );
  }
  if (transactionType) {
    chips.push(
      renderChip(
        transactionType === "income"
          ? t("filters.active.income", { defaultValue: "Income" })
          : t("filters.active.expenses", { defaultValue: "Expenses" }),
        () => setTransactionType(undefined),
        "type-chip",
      ),
    );
  }
  if (limit !== undefined) {
    chips.push(
      renderChip(
        sortOrder === "smallest"
          ? t("filters.active.smallest", {
              count: limit,
              defaultValue: "Smallest {{count}}",
            })
          : t("filters.active.largest", {
              count: limit,
              defaultValue: "Largest {{count}}",
            }),
        () => {
          setLimit(undefined);
          setSortOrder(undefined);
        },
        "limit-chip",
      ),
    );
  }

  // Search Term
  if (searchTerm) {
    chips.push(
      renderChip(
        t("filters.active.search", {
          query: searchTerm,
          defaultValue: `Search: "${searchTerm}"`,
        }),
        () => setSearchTerm(""),
        "search-term",
      ),
    );
  }

  // Always shown, so the page does not jump when the first filter is applied
  // and it is clear that "nothing" means no filters, not a missing row.
  return (
    <div
      ref={groupRef}
      role="group"
      aria-live="polite"
      aria-label={t("filters.active.label", {
        defaultValue: "Applied filters",
      })}
      // One row that scrolls sideways on phones (like the "Understood as" chips in
      // the search box), so many filters cost one line instead of several.
      className="flex min-h-[32px] flex-nowrap items-center gap-2 overflow-x-auto px-1 pb-1 text-sm sm:flex-wrap sm:overflow-visible sm:pb-0"
    >
      {chips.length > 0 ? (
        chips
      ) : (
        <span className="text-muted-foreground">
          {t("filters.active.none", { defaultValue: "No filters applied" })}
        </span>
      )}
    </div>
  );
};
