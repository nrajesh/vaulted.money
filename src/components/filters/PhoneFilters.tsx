import * as React from "react";
import { RefreshCw, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ActiveFilterChips } from "@/components/filters/ActiveFiltersDisplay";
import {
  useActiveFilterCount,
  type ActiveFilters,
} from "@/components/filters/activeFilters";

/** The filters the button counts and the sheet shows and clears. */
export interface PhoneFilterState extends ActiveFilters {
  excludeTransfers: boolean;
  setExcludeTransfers: (exclude: boolean) => void;
}

interface Props {
  filters: PhoneFilterState;
  /** What the page's own Reset does (each screen resets its own set). */
  onReset: () => void;
  /** Scheduled transactions has no "Exclude transfers" switch. */
  showExcludeTransfers?: boolean;
  className?: string;
}

/**
 * The one phone filter control, the same on every screen with a filter block
 * (Transactions, Overview, Charts, Reports, Scheduled transactions): a "Filters"
 * button with a count of what is applied, which opens a bottom sheet with the
 * applied chips, the "Exclude transfers" switch and Reset. It sits beside the
 * search box. Phones only: from 640px the page shows the chips and switch
 * inline, as before. The count and the sheet read the page's current filters,
 * so filters saved with the ledger show at once on load.
 */
export const PhoneFilters = ({
  filters,
  onReset,
  showExcludeTransfers = true,
  className,
}: Props) => {
  const { t } = useTranslation();
  const switchId = React.useId();
  const doneRef = React.useRef<HTMLButtonElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const count = useActiveFilterCount(filters, showExcludeTransfers);

  const label = t("filters.phone.button", { defaultValue: "Filters" });
  const accessibleName =
    count > 0
      ? t("filters.phone.buttonApplied", {
          count,
          defaultValue: "Filters, {{count}} applied",
        })
      : label;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          data-phone-filters=""
          aria-label={accessibleName}
          className={cn("h-11 shrink-0 gap-2 px-3 sm:hidden", className)}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {/* The space keeps the two words apart for tools that read the text. */}
          <span>{label}</span>{" "}
          {count > 0 && (
            <span
              data-phone-filters-count=""
              aria-hidden="true"
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold tabular-nums text-primary-foreground"
            >
              {count}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent
        ref={contentRef}
        side="bottom"
        // Start on the sheet itself: the first control is a chip, and one
        // keypress would remove a filter nobody meant to touch.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          contentRef.current?.focus();
        }}
        className="max-h-[85dvh] space-y-4 overflow-y-auto rounded-t-2xl pb-[calc(1.5rem+env(safe-area-inset-bottom))] pl-[calc(1.5rem+var(--safe-area-left))] pr-[calc(1.5rem+var(--safe-area-right))]"
      >
        <SheetHeader className="pr-10">
          <SheetTitle>
            {t("filters.phone.title", { defaultValue: "Filters" })}
          </SheetTitle>
        </SheetHeader>

        <ActiveFilterChips
          filters={filters}
          wrap
          focusWhenEmpty={() => doneRef.current}
        />

        {showExcludeTransfers && (
          <div className="flex min-h-11 items-center justify-between gap-3 px-1">
            <label
              htmlFor={switchId}
              className="min-w-0 flex-1 break-words text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t("filters.searchBar.excludeTransfers", {
                defaultValue: "Exclude transfers",
              })}
            </label>
            <Switch
              id={switchId}
              checked={filters.excludeTransfers}
              onCheckedChange={filters.setExcludeTransfers}
              className="touch-target"
            />
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          disabled={count === 0}
          className="h-auto min-h-11 w-full gap-2 whitespace-normal"
        >
          <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("filters.phone.reset", { defaultValue: "Reset filters" })}
        </Button>
        <SheetClose asChild>
          <Button
            ref={doneRef}
            type="button"
            className="h-auto min-h-11 w-full whitespace-normal"
          >
            {t("filters.phone.done", { defaultValue: "Done" })}
          </Button>
        </SheetClose>
      </SheetContent>
    </Sheet>
  );
};
