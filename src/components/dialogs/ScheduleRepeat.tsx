import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Interval } from "@/utils/scheduleInterval";

/** "Repeats every [3] [months]", for a schedule. */
export const ScheduleRepeat = ({
  every,
  onChange,
  error,
  row,
}: {
  every: Interval;
  onChange: (next: Interval) => void;
  error?: string;
  /** A row of the phone form rather than a field of the wide one. */
  row?: boolean;
}) => {
  const { t } = useTranslation();
  const id = useId();
  const units = {
    d: t("scheduled.dialog.days", { defaultValue: "Days" }),
    w: t("scheduled.dialog.weeks", { defaultValue: "Weeks" }),
    m: t("scheduled.dialog.months", { defaultValue: "Months" }),
    y: t("scheduled.dialog.years", { defaultValue: "Years" }),
  };
  return (
    <div className={row ? "" : "min-w-0 space-y-2"}>
      <div
        className={
          row
            ? "flex min-h-14 flex-wrap items-center gap-2 px-4 py-2"
            : "flex flex-col gap-2"
        }
      >
        <label
          htmlFor={id}
          className={
            row ? "min-w-0 flex-1 text-base font-medium" : "text-sm font-medium"
          }
        >
          {t("scheduled.dialog.frequency", { defaultValue: "Repeats" })}
        </label>
        <div className="flex gap-2">
          <Input
            id={id}
            type="number"
            inputMode="numeric"
            min="1"
            value={every.value}
            onChange={(e) => onChange({ ...every, value: e.target.value })}
            className="w-20 text-right text-base md:text-sm"
          />
          <Select
            value={every.unit}
            onValueChange={(unit) => onChange({ ...every, unit })}
          >
            <SelectTrigger
              className="w-32"
              aria-label={t("scheduled.dialog.frequencyUnitLabel", {
                defaultValue: "Unit",
              })}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(units).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {error && (
        <p
          className={`text-sm text-destructive-text ${row ? "px-4 pb-2" : ""}`}
        >
          {error}
        </p>
      )}
    </div>
  );
};
