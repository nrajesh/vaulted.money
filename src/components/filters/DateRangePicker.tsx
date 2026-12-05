"use client";

import * as React from "react";
import { CalendarIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDisplayDate } from "@/utils/dateFormat";
import { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DateRangePickerProps extends React.HTMLAttributes<HTMLDivElement> {
  date: DateRange | undefined;
  onDateChange: (date: DateRange | undefined) => void;
  triggerClassName?: string;
}

export function DateRangePicker({
  className,
  date,
  onDateChange,
  triggerClassName,
}: DateRangePickerProps) {
  const { t, i18n } = useTranslation();
  return (
    <div className={cn("grid gap-2", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className={cn(
              "w-full justify-start text-left font-normal",
              !date && "text-muted-foreground",
              triggerClassName,
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date?.from ? (
              date.to ? (
                <>
                  {formatDisplayDate(date.from, i18n.language)} -{" "}
                  {formatDisplayDate(date.to, i18n.language)}
                </>
              ) : (
                formatDisplayDate(date.from, i18n.language)
              )
            ) : (
              <span>
                {t("dateRange.pick", { defaultValue: "Pick a date" })}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            autoFocus
            mode="range"
            defaultMonth={date?.from}
            selected={date}
            onSelect={onDateChange}
            numberOfMonths={2}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
