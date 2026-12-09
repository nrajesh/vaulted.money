import * as React from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, X } from "lucide-react";
import { TransactionSearchBox } from "@/components/filters/TransactionSearchBox";
import { LocalFilterState } from "@/hooks/transactions/useLocalTransactionFilters";
import { hasAnyFilter } from "./hasAnyFilter";
import { useTranslation } from "react-i18next";

interface Props {
  filterState: LocalFilterState;
  targetId?: string | null;
  onClearId?: () => void;
}

/**
 * The shared transaction search box, on the page's own filter state. Reset is
 * an icon beside the box, and only there while a filter is set; the "No
 * filters applied" row above the box stays, so nothing moves when the first
 * filter is added.
 */
export const ScheduledSearchFilterBar: React.FC<Props> = ({
  filterState,
  targetId,
  onClearId,
}) => {
  const { t } = useTranslation();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const resetLabel = t("filters.scheduled.reset", { defaultValue: "Reset" });

  const handleReset = () => {
    filterState.handleResetFilters();
    // The button leaves with the filters; keep the keyboard on the search box.
    requestAnimationFrame(() =>
      containerRef.current
        ?.querySelector<HTMLElement>('[role="combobox"]')
        ?.focus(),
    );
  };

  return (
    <div ref={containerRef} className="w-full space-y-4">
      <TransactionSearchBox
        filters={filterState}
        onReset={handleReset}
        showExcludeTransfers={false}
        placeholder={t("filters.scheduled.placeholder", {
          defaultValue: "Search future transactions...",
        })}
        trailing={
          hasAnyFilter(filterState) ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleReset}
              aria-label={resetLabel}
              title={resetLabel}
              className="h-11 w-11 shrink-0"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : undefined
        }
      />

      {targetId && (
        <div className="flex flex-wrap items-center justify-end gap-2 px-1">
          <div className="flex items-center gap-1 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 px-2.5 py-1 rounded-full text-xs font-medium animate-in fade-in zoom-in-95">
            <span>
              {t("filters.scheduled.filteredByReference", {
                defaultValue: "Filtered by reference",
              })}
            </span>
            <button
              onClick={onClearId}
              className="ml-1 hover:bg-blue-200 dark:hover:bg-blue-800 rounded-full p-0.5 transition-colors"
            >
              <X className="h-3 w-3" />
              <span className="sr-only">
                {t("filters.scheduled.clearReferenceFilter", {
                  defaultValue: "Clear reference filter",
                })}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
