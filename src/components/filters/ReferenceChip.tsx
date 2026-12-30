import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

/**
 * Says a list was opened from somewhere else (one linked entry, or a tapped
 * budget, account or report line), and lets the user leave that.
 */
export const ReferenceChip = ({
  onClear,
  restores = false,
}: {
  onClear: () => void;
  /** Leaving puts back the filters from before. */
  restores?: boolean;
}) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 px-1">
      <div className="flex items-center gap-1 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 px-2.5 py-1 rounded-full text-xs font-medium animate-in fade-in zoom-in-95">
        <span>
          {t("filters.scheduled.filteredByReference", {
            defaultValue: "Filtered by reference",
          })}
        </span>
        <button
          type="button"
          onClick={onClear}
          className="touch-target ml-1 hover:bg-blue-200 dark:hover:bg-blue-800 rounded-full p-0.5 transition-colors"
        >
          <X className="h-3 w-3" aria-hidden="true" />
          <span className="sr-only">
            {restores
              ? t("filters.phone.backToPrevious", {
                  defaultValue: "Back to previous filters",
                })
              : t("filters.scheduled.clearReferenceFilter", {
                  defaultValue: "Clear reference filter",
                })}
          </span>
        </button>
      </div>
    </div>
  );
};
