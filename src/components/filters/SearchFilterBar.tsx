import type { ReactNode } from "react";
import { ReferenceChip } from "@/components/filters/ReferenceChip";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { RefreshCw } from "lucide-react";
import { useTransactionFilters } from "@/hooks/transactions/useTransactionFilters";
import { TransactionSearchBox } from "@/components/filters/TransactionSearchBox";
import { useTheme } from "@/contexts/ThemeContext";
import { useTranslation } from "react-i18next";

/**
 * Common component for Search and Filtering across the app.
 * Persists state via useTransactionFilters hook.
 * `trailing` is a control for the page (Transactions puts its layout switch
 * there) that shares the row with Reset instead of taking a row of its own.
 * `showsOneEntry` is for a page that already shows its own reference chip.
 */
export const SearchFilterBar = ({
  trailing,
  showsOneEntry = false,
}: {
  trailing?: ReactNode;
  showsOneEntry?: boolean;
}) => {
  const { t } = useTranslation();
  const filters = useTransactionFilters();
  const { excludeTransfers, setExcludeTransfers, setRawSearchQuery } = filters;
  const { isFinancialPulse } = useTheme();

  const handleReset = () => {
    setRawSearchQuery("");
    filters.handleResetFilters();
  };

  return (
    <>
      <TransactionSearchBox
        filters={filters}
        onReset={handleReset}
        // One compact row under the box from 640px: the switch on the left, the
        // applied filters in the middle, Reset on the right. Phones have all of
        // them in the Filters sheet beside the search box.
        toolbar={{
          leading: (
            <div className="flex min-w-0 items-center gap-2">
              <Switch
                id="exclude-transfers"
                checked={excludeTransfers}
                onCheckedChange={setExcludeTransfers}
                className={
                  isFinancialPulse ? "data-[state=checked]:bg-indigo-500" : ""
                }
              />
              <label
                htmlFor="exclude-transfers"
                className="min-w-0 text-sm font-medium leading-none text-slate-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-70 dark:text-slate-300"
              >
                {t("filters.searchBar.excludeTransfers", {
                  defaultValue: "Exclude transfers",
                })}
              </label>
            </div>
          ),
          end: (
            <>
              {trailing}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="h-9 shrink-0 px-2 text-muted-foreground sm:h-8"
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                {t("filters.searchBar.reset", { defaultValue: "Reset" })}
              </Button>
            </>
          ),
        }}
      />
      {filters.isReference && !showsOneEntry && (
        <div className="pt-2">
          <ReferenceChip restores onClear={filters.leaveReference} />
        </div>
      )}
    </>
  );
};
