import { useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarDays, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/**
 * A date picked from the app's own calendar, so days that are not allowed
 * cannot be tapped. Phone date wheels ignore a date box's `min`.
 */
export const DayField = ({
  label,
  value,
  text,
  min,
  onChange,
  onClear,
  clearLabel,
  row,
}: {
  label: string;
  /** "yyyy-MM-dd", or empty. */
  value: string;
  /** The value as shown. */
  text: string;
  /** The first day that can be picked. */
  min: string;
  onChange: (day: string) => void;
  /** Given for an optional date. */
  onClear?: () => void;
  clearLabel?: string;
  /** A row of the phone form rather than a field of the wide one. */
  row?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const selected = value ? parseISO(value) : undefined;
  return (
    <div className={row ? "" : "flex flex-col gap-2"}>
      {!row && <span className="text-sm font-medium">{label}</span>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant={row ? "ghost" : "outline"}
            aria-label={`${label}: ${text}`}
            className={
              row
                ? "flex h-auto min-h-14 w-full items-center gap-3 whitespace-normal rounded-none px-4 py-3 text-left text-base font-normal"
                : "h-10 w-full justify-between px-3 font-normal"
            }
          >
            {row && <span className="min-w-0 flex-1 font-medium">{label}</span>}
            <span className={row ? "text-muted-foreground" : ""}>{text}</span>
            {row ? (
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
            ) : (
              <CalendarDays className="h-4 w-4 opacity-60" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected ?? parseISO(min)}
            disabled={{ before: parseISO(min) }}
            onSelect={(day) => {
              if (day) onChange(format(day, "yyyy-MM-dd"));
              setOpen(false);
            }}
          />
          {onClear && value && (
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => {
                onClear();
                setOpen(false);
              }}
            >
              {clearLabel}
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};
