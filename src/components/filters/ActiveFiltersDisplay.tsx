import * as React from "react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

import { badgeVariants } from "@/components/ui/badge";
import { X } from "lucide-react";
import {
  useActiveFilterItems,
  type ActiveFilterItem,
  type ActiveFilters,
} from "@/components/filters/activeFilters";

export type { ActiveFilters, ActiveFilterItem };

/**
 * The applied filters as removable chips. On phones the Filters sheet shows
 * them wrapped (`wrap`); on the page they scroll sideways in one row.
 */
export const ActiveFilterChips = ({
  filters,
  wrap = false,
  focusWhenEmpty,
}: {
  filters: ActiveFilters;
  wrap?: boolean;
  /** Where focus goes when the last chip is removed (default: the search box). */
  focusWhenEmpty?: () => HTMLElement | null | undefined;
}) => {
  const { t } = useTranslation();
  const chips = useActiveFilterItems(filters);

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
      (
        focusWhenEmpty?.() ??
        group.parentElement?.querySelector<HTMLElement>('[role="combobox"]')
      )?.focus();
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

  // A chip is a button so the keyboard can reach it; it is 44px tall on phones.
  const renderChip = ({ label, onRemove, key }: ActiveFilterItem) => (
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
        "min-h-11 max-w-full min-w-0 cursor-pointer gap-1 sm:min-h-0 sm:shrink",
        // In the sheet a long label (a date range) wraps instead of being cut.
        wrap
          ? "h-auto shrink whitespace-normal text-left"
          : "shrink-0 whitespace-nowrap",
      )}
    >
      <span className={cn("min-w-0", wrap ? "break-words" : "truncate")}>
        {label}
      </span>
      <X className="h-3 w-3 shrink-0" aria-hidden="true" />
    </button>
  );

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
      className={cn(
        "flex min-h-[32px] items-center gap-2 px-1 text-sm",
        wrap
          ? "flex-wrap"
          : "flex-nowrap overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0",
      )}
    >
      {chips.length > 0 ? (
        chips.map(renderChip)
      ) : (
        <span className="text-muted-foreground">
          {t("filters.active.none", { defaultValue: "No filters applied" })}
        </span>
      )}
    </div>
  );
};
