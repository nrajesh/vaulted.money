import { ReferenceChip } from "@/components/filters/ReferenceChip";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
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

      {targetId && <ReferenceChip onClear={() => onClearId?.()} />}
    </div>
  );
};
