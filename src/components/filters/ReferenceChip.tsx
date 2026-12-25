import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Says a list shows one linked entry only, and lets the user leave that. */
export const ReferenceChip = ({ onClear }: { onClear: () => void }) => {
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
            {t("filters.scheduled.clearReferenceFilter", {
              defaultValue: "Clear reference filter",
            })}
          </span>
        </button>
      </div>
    </div>
  );
};
