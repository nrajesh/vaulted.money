import React from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { useCurrency } from "@/contexts/CurrencyContext";

/** "Monday, 7 December 2026" in the app language, for screen readers. */
const spokenDate = (day: Date, language: string) => {
  try {
    return new Intl.DateTimeFormat(language, { dateStyle: "full" }).format(day);
  } catch {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(
      day,
    );
  }
};

interface CalendarGridProps {
  currentDate: Date;
  onDateChange: (date: Date) => void;
  selectedDate: Date | null;
  onSelectDate: (date: Date) => void;
  dayData: Record<
    string,
    { count: number; netAmount: number; hasScheduled: boolean }
  >;
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  currentDate,
  onDateChange,
  selectedDate,
  onSelectDate,
  dayData,
}) => {
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const handlePrevMonth = () => onDateChange(subMonths(currentDate, 1));
  const handleNextMonth = () => onDateChange(addMonths(currentDate, 1));

  return (
    <Card className="h-full flex flex-col overflow-hidden">
      <CardHeader className="shrink-0 space-y-0 border-b border-border/60 p-3 sm:p-6 sm:pb-4">
        {/* Month, year, Today and the arrows share one row on a phone. It still
            wraps instead of switching to a row at a fixed width: on iPad the
            details sit beside the calendar, and a forced row cut off the
            month arrows. */}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 sm:gap-3">
          <div className="flex items-center gap-1 rounded-2xl bg-muted/40 p-1 sm:gap-2">
            <Select
              value={currentDate.getMonth().toString()}
              onValueChange={(value) => {
                const newDate = new Date(currentDate);
                newDate.setMonth(parseInt(value));
                onDateChange(newDate);
              }}
            >
              <SelectTrigger className="h-11 min-w-[4.25rem] justify-center gap-1 rounded-xl border-none bg-transparent px-2 font-semibold text-base shadow-none focus:ring-0 sm:min-w-[8rem] sm:px-3">
                <SelectValue className="text-center">
                  {/* A short month name on narrow screens, so "December" is not cut off at Larger text. */}
                  <span className="sm:hidden">
                    {format(currentDate, "MMM")}
                  </span>
                  <span className="hidden sm:inline">
                    {format(currentDate, "MMMM")}
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }).map((_, i) => (
                  <SelectItem key={i} value={i.toString()}>
                    {format(new Date(2024, i, 1), "MMMM")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={currentDate.getFullYear().toString()}
              onValueChange={(value) => {
                const newDate = new Date(currentDate);
                newDate.setFullYear(parseInt(value));
                onDateChange(newDate);
              }}
            >
              <SelectTrigger className="h-11 min-w-[4.75rem] justify-center gap-1 rounded-xl border-none bg-transparent px-2 font-semibold text-base shadow-none focus:ring-0 sm:min-w-[6rem] sm:px-3">
                <SelectValue className="text-center">
                  {format(currentDate, "yyyy")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 21 }).map((_, i) => {
                  const year = new Date().getFullYear() - 10 + i;
                  return (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="ml-auto flex items-center justify-end gap-1 sm:gap-2">
            <Button
              variant="ghost"
              onClick={() => onDateChange(new Date())}
              className="h-10 rounded-xl px-2 text-sm font-medium sm:px-3"
            >
              Today
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handlePrevMonth}
                  aria-label="Previous month"
                  className="h-10 w-10 rounded-xl"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Previous month</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleNextMonth}
                  aria-label="Next month"
                  className="h-10 w-10 rounded-xl"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Next month</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3 sm:p-5">
        <div className="mb-2 grid shrink-0 grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:mb-3 sm:gap-2 sm:text-sm sm:tracking-normal">
          {weekDays.map((day) => (
            <div key={day}>{day}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 content-start auto-rows-[4.5rem] gap-1.5 sm:auto-rows-[5.25rem] sm:gap-2">
          {calendarDays.map((day) => {
            const dateKey = format(day, "yyyy-MM-dd");
            const data = dayData[dateKey] || {
              count: 0,
              netAmount: 0,
              hasScheduled: false,
            };
            const count = data.count;
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const isCurrentMonth = isSameMonth(day, monthStart);
            const isToday = isSameDay(day, new Date());

            let bgClass = "bg-card";
            if (data.netAmount !== 0) {
              if (data.netAmount > 0)
                bgClass = "bg-green-50 dark:bg-green-900/30";
              else if (data.netAmount < 0)
                bgClass = "bg-red-50 dark:bg-red-900/30";
            }

            if (isSelected) {
              bgClass =
                "border-primary bg-primary/10 shadow-[0_0_0_1px_hsl(var(--primary))]";
            } else if (!isCurrentMonth) {
              bgClass = "bg-muted/10";
            }

            const hasScheduled = data.hasScheduled;

            // A day is a real button: it takes focus, Enter and Space pick it,
            // and the name says the date, the count and the net amount so the
            // colour is not the only clue.
            const date = spokenDate(day, i18n.language);
            const summary =
              count === 0
                ? t("a11y.calendar.dayNone", {
                    date,
                    defaultValue: "{{date}}: no transactions",
                  })
                : t("a11y.calendar.dayCount", {
                    date,
                    count,
                    amount: formatCurrency(data.netAmount),
                    defaultValue:
                      "{{date}}: {{count}} transactions, net {{amount}}",
                  });
            const label = hasScheduled
              ? t("a11y.calendar.dayScheduled", {
                  label: summary,
                  defaultValue: "{{label}}. Has a scheduled transaction.",
                })
              : summary;

            return (
              <button
                type="button"
                key={day.toISOString()}
                onClick={() => onSelectDate(day)}
                aria-label={label}
                aria-pressed={!!isSelected}
                aria-current={isToday ? "date" : undefined}
                className={cn(
                  "relative flex h-full min-h-[4.1rem] w-full cursor-pointer appearance-none flex-col items-center justify-between rounded-2xl border px-1 py-2 text-center transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background sm:min-h-[5rem] sm:px-2 sm:py-2.5",
                  !isCurrentMonth && "text-muted-foreground/90",
                  !isSelected && "border-transparent",
                  bgClass,
                )}
              >
                {hasScheduled && (
                  <div
                    className={cn(
                      "absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full sm:right-2 sm:top-2",
                      isSelected ? "bg-primary" : "bg-blue-400",
                    )}
                    aria-hidden="true"
                  />
                )}

                <div
                  data-day-number=""
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full text-base font-semibold sm:h-9 sm:w-9",
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : isToday
                        ? "bg-accent text-accent-foreground"
                        : "text-foreground",
                    !isCurrentMonth &&
                      !isSelected &&
                      !isToday &&
                      "text-muted-foreground/90",
                  )}
                >
                  {format(day, "d")}
                </div>

                {count > 0 && (
                  <div className="flex w-full items-center justify-center gap-0.5">
                    {/* A sign as well as the colour: more in, or more out. */}
                    {data.netAmount !== 0 && (
                      <span
                        data-testid="calendar-day-sign"
                        aria-hidden="true"
                        className="text-xs font-bold leading-none text-foreground"
                      >
                        {data.netAmount > 0 ? "+" : "\u2212"}
                      </span>
                    )}
                    {/* The bare number at every width: the legend says what it
                        counts, the button's name says it in words, and a word
                        after it spilled out of narrow days (iPad with the
                        details beside the calendar). */}
                    <div
                      data-testid="calendar-day-count"
                      className="w-fit rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-primary sm:px-2 sm:text-xs"
                    >
                      {count}
                    </div>
                  </div>
                )}

                {count === 0 && <div className="h-4 sm:h-[18px]" aria-hidden />}
              </button>
            );
          })}
        </div>
        <ul
          aria-label={t("a11y.calendar.legendTitle", {
            defaultValue: "How to read the days",
          })}
          className="mt-4 flex shrink-0 flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
        >
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="flex h-4 w-4 items-center justify-center rounded-sm border bg-green-50 text-xs font-bold leading-none text-foreground dark:bg-green-900/30"
            >
              +
            </span>
            {t("a11y.calendar.legendIncome", {
              defaultValue: "Green: more came in than went out",
            })}
          </li>
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="flex h-4 w-4 items-center justify-center rounded-sm border bg-red-50 text-xs font-bold leading-none text-foreground dark:bg-red-900/30"
            >
              −
            </span>
            {t("a11y.calendar.legendSpending", {
              defaultValue: "Red: more went out than came in",
            })}
          </li>
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-blue-400"
            />
            {t("a11y.calendar.legendScheduled", {
              defaultValue: "Blue dot: a scheduled transaction is due",
            })}
          </li>
          <li>
            {t("a11y.calendar.legendCount", {
              defaultValue:
                "Number: transactions that day, scheduled ones included",
            })}
          </li>
        </ul>
      </CardContent>
    </Card>
  );
};
