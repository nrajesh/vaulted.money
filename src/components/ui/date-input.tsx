import * as React from "react";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";
import { formatDisplayDate } from "@/utils/dateFormat";

/**
 * A date box. In a phone form it reads as a row like the transaction window's:
 * the date as text, or "Not set". An iPhone draws an empty date box as nothing
 * at all, so the field could not be seen. The styles are `.phone-fields` in
 * globals.css; everywhere else this is the plain date box.
 */
export const DateInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentProps<typeof Input>, "type" | "value"> & {
    /** "yyyy-MM-dd", or empty. */
    value?: string | null;
  }
>(({ value, onClick, ...props }, ref) => {
  const { t, i18n } = useTranslation();
  return (
    <div data-field-value="" data-date-field="" className="min-w-0">
      <Input
        {...props}
        ref={ref}
        type="date"
        value={value || ""}
        onClick={(event) => {
          onClick?.(event);
          // Unseen in a phone form, so a click anywhere has to open the picker.
          const box = event.currentTarget;
          if (getComputedStyle(box).opacity !== "0") return;
          try {
            box.showPicker?.();
          } catch {
            // Already open, or the browser opens it by itself.
          }
        }}
      />
      <span
        data-date-text=""
        aria-hidden="true"
        className="hidden min-h-10 items-center justify-end gap-3 text-right text-base text-muted-foreground"
      >
        {value
          ? formatDisplayDate(`${value}T12:00:00`, i18n.language)
          : t("phoneForms.notSet", { defaultValue: "Not set" })}
        <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
      </span>
    </div>
  );
});
DateInput.displayName = "DateInput";
