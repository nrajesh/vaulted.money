import { useId, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatDateToYYYYMMDD, parseStoredDate } from "@/lib/utils";
import { formatDayHeading } from "@/utils/dateFormat";
import { repeatDayName } from "@/utils/repeatLabel";
import {
  dateOnDay,
  dateOnWeekday,
  isMonthBased,
  nextScheduleDate,
  readRepeatOn,
  REPEAT_DAYS,
  REPEAT_PLACES,
  settleRule,
  startRule,
  type RepeatDay,
} from "@/utils/repeatRule";
import { ownDay, repeatRuleOf, type RepeatChoice } from "@/utils/repeatChoice";

/** Radix has no empty value; this one is "a day of the month". */
const OWN_DAY = "date";
const DAYS_OF_MONTH = Array.from({ length: 31 }, (_, i) => String(i + 1));

/** Beside the controls while it fits; they move below it, never over it. */
const ROW_LABEL = "max-w-full shrink-0 grow text-base font-medium";

const Choice = ({
  label,
  row,
  children,
}: {
  label: string;
  row?: boolean;
  children: ReactNode;
}) => (
  <div
    className={
      row
        ? "flex min-h-14 flex-wrap items-center gap-2 border-t px-4 py-2"
        : "flex flex-col gap-2"
    }
  >
    <span
      aria-hidden="true"
      className={row ? ROW_LABEL : "text-sm font-medium"}
    >
      {label}
    </span>
    <div
      className={cn(
        "flex flex-wrap gap-2",
        row && "ml-auto max-w-full justify-end",
      )}
    >
      {children}
    </div>
  </div>
);

/** One of the lists: "Last", "Weekday", "Friday before". */
const Pick = ({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [value: string, label: string][];
  onChange: (value: string) => void;
}) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger className="w-auto min-w-32 gap-2" aria-label={label}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {options.map(([each, text]) => (
        <SelectItem key={each} value={each}>
          {text}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

/**
 * "Repeats every [3] [months]", for a schedule. Months and years also ask for
 * the day: one of the month, or "the last weekday". Weeks ask for the weekday.
 * A day of the month or week is the schedule's own date, so picking one there
 * moves the date.
 */
export const ScheduleRepeat = ({
  every,
  date,
  onChange,
  onDateChange,
  error,
  row,
}: {
  every: RepeatChoice;
  /** The schedule's date (yyyy-MM-dd), whose day is used unless one is named. */
  date: string;
  onChange: (next: RepeatChoice) => void;
  onDateChange: (date: string) => void;
  error?: string;
  /** A row of the phone form rather than a field of the wide one. */
  row?: boolean;
}) => {
  const { t, i18n } = useTranslation();
  const id = useId();
  const units = {
    d: t("scheduled.dialog.days", { defaultValue: "Days" }),
    w: t("scheduled.dialog.weeks", { defaultValue: "Weeks" }),
    m: t("scheduled.dialog.months", { defaultValue: "Months" }),
    y: t("scheduled.dialog.years", { defaultValue: "Years" }),
  };

  const rule = repeatRuleOf(every, date);
  const named = readRepeatOn(every.on);
  const day = ownDay(every, date);
  const asksDay = isMonthBased(rule.frequency) && !!date;
  const asksWeekday = every.unit === "w" && !!date;
  const onWeekday = t("scheduled.repeatOn.onWeekday", { defaultValue: "On" });

  // Trying several days counts from the date there was before the first one,
  // so the 5th and then the 20th does not end up a month too late.
  const picked = useRef<{ from: string; to: string } | null>(null);
  const moveTo = (find: (from: string) => string) => {
    const from = picked.current?.to === date ? picked.current.from : date;
    const to = find(from);
    picked.current = { from, to };
    onDateChange(to);
    return to;
  };
  const pickDayOfMonth = (chosen: number) =>
    onChange({
      ...every,
      on: "",
      saved: {
        date: moveTo((from) => dateOnDay(from, chosen, every.unit === "y")),
        day: chosen,
      },
    });

  const label = t("scheduled.repeatOn.label", { defaultValue: "On the" });
  const onWeekend = t("scheduled.repeatOn.onWeekend", {
    defaultValue: "If it's a weekend",
  });
  const places = {
    first: t("scheduled.repeatOn.first", { defaultValue: "First" }),
    second: t("scheduled.repeatOn.second", { defaultValue: "Second" }),
    third: t("scheduled.repeatOn.third", { defaultValue: "Third" }),
    fourth: t("scheduled.repeatOn.fourth", { defaultValue: "Fourth" }),
    last: t("scheduled.repeatOn.last", { defaultValue: "Last" }),
  };

  const nextDates = () => {
    let next = parseStoredDate(settleRule({ ...rule, date }).date);
    const steps = startRule(rule, next);
    const dates = [next];
    while (dates.length < 3) dates.push((next = nextScheduleDate(next, steps)));
    return dates
      .map((each) =>
        formatDayHeading(formatDateToYYYYMMDD(each), i18n.language),
      )
      .join(" · ");
  };
  /** "First day" is simply the 1st; "Last day" says something. */
  const daysFor = (place: string, now?: RepeatDay) =>
    REPEAT_DAYS.filter(
      (each) => each !== "day" || place === "last" || now === "day",
    );

  return (
    <div className={row ? "" : "min-w-0 space-y-2"}>
      <div
        className={
          row
            ? "flex min-h-14 flex-wrap items-center gap-2 px-4 py-2"
            : "flex flex-col gap-2"
        }
      >
        <label htmlFor={id} className={row ? ROW_LABEL : "text-sm font-medium"}>
          {t("scheduled.dialog.frequency", { defaultValue: "Repeats" })}
        </label>
        <div className={cn("flex gap-2", row && "ml-auto")}>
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
      {asksDay && (
        <Choice label={label} row={row}>
          <Pick
            label={label}
            value={named?.place ?? OWN_DAY}
            options={[
              [OWN_DAY, t("scheduled.repeatOn.date", { defaultValue: "Date" })],
              ...REPEAT_PLACES.map((place): [string, string] => [
                place,
                places[place],
              ]),
            ]}
            onChange={(place) => {
              const kept = named?.day === "day" ? undefined : named?.day;
              const other = place === "last" ? "day" : "monday";
              onChange({
                ...every,
                on: place === OWN_DAY ? "" : `${place}-${kept ?? other}`,
              });
            }}
          />
          {named ? (
            <Pick
              label={t("scheduled.repeatOn.dayLabel", {
                defaultValue: "Which day",
              })}
              value={named.day}
              options={daysFor(named.place, named.day).map((each) => [
                each,
                repeatDayName(each, t, i18n.language),
              ])}
              onChange={(each) =>
                onChange({ ...every, on: `${named.place}-${each}` })
              }
            />
          ) : (
            <Pick
              label={t("scheduled.repeatOn.dayLabel", {
                defaultValue: "Which day",
              })}
              value={String(day)}
              options={DAYS_OF_MONTH.map((each) => [each, each])}
              onChange={(each) => pickDayOfMonth(Number(each))}
            />
          )}
        </Choice>
      )}
      {asksWeekday && (
        <Choice label={onWeekday} row={row}>
          <Pick
            label={onWeekday}
            value={String(parseStoredDate(date).getDay())}
            options={REPEAT_DAYS.slice(0, 7).map((each, index) => [
              // Monday first; for a date Sunday is 0.
              String((index + 1) % 7),
              repeatDayName(each, t, i18n.language),
            ])}
            onChange={(each) =>
              void moveTo((from) => dateOnWeekday(from, Number(each)))
            }
          />
        </Choice>
      )}
      {asksDay && !named && (
        <Choice label={onWeekend} row={row}>
          <Pick
            label={onWeekend}
            value={every.weekend || "keep"}
            options={[
              [
                "keep",
                t("scheduled.repeatOn.keep", { defaultValue: "Keep the day" }),
              ],
              [
                "before",
                t("scheduled.repeatOn.before", {
                  defaultValue: "Friday before",
                }),
              ],
              [
                "after",
                t("scheduled.repeatOn.after", { defaultValue: "Monday after" }),
              ],
            ]}
            onChange={(weekend) =>
              onChange({
                ...every,
                weekend:
                  weekend === "keep"
                    ? ""
                    : (weekend as RepeatChoice["weekend"]),
              })
            }
          />
        </Choice>
      )}
      {(asksDay || asksWeekday) && (
        <p
          className={`text-sm text-muted-foreground ${row ? "px-4 pb-3" : ""}`}
        >
          {asksDay && !named && day > 28 && (
            <span className="block">
              {t("scheduled.repeatOn.shorter", {
                defaultValue: "Shorter months use their last day.",
              })}
            </span>
          )}
          <span className="block">
            {t("scheduled.repeatOn.next", {
              dates: nextDates(),
              defaultValue: "Next: {{dates}}",
            })}
          </span>
        </p>
      )}
    </div>
  );
};
