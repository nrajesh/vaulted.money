import { useRef, useState } from "react";
import { addMonths, format, parseISO, startOfMonth } from "date-fns";
import { CalendarDays, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useIsCompactScreen } from "@/hooks/use-mobile";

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
  const firstDay = parseISO(min);
  const [month, setMonth] = useState(selected ?? firstDay);
  const touch = useRef<{ x: number; y: number } | null>(null);
  // A phone has no room above or below the field, so the calendar gets the
  // middle of the screen there.
  const compact = useIsCompactScreen();
  const [Root, Trigger] = compact
    ? [Dialog, DialogTrigger]
    : [Popover, PopoverTrigger];

  // Left or up shows the next month, right or down the one before.
  const swipe = (x: number, y: number) => {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const [dx, dy] = [x - from.x, y - from.y];
    const distance = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(distance) < 50) return;
    const next = addMonths(month, distance < 0 ? 1 : -1);
    if (next >= startOfMonth(firstDay)) setMonth(next);
  };

  const picker = (
    <>
      <div
        data-testid="day-swipe"
        className="flex touch-none justify-center"
        onTouchStart={(e) => {
          const { clientX, clientY } = e.touches[0];
          touch.current = { x: clientX, y: clientY };
        }}
        onTouchEnd={(e) => {
          const { clientX, clientY } = e.changedTouches[0];
          swipe(clientX, clientY);
        }}
      >
        <Calendar
          mode="single"
          selected={selected}
          month={month}
          onMonthChange={setMonth}
          startMonth={firstDay}
          disabled={{ before: firstDay }}
          onSelect={(day) => {
            if (day) onChange(format(day, "yyyy-MM-dd"));
            setOpen(false);
          }}
        />
      </div>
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
    </>
  );
  return (
    <div className={row ? "" : "flex flex-col gap-2"}>
      {!row && <span className="text-sm font-medium">{label}</span>}
      <Root
        open={open}
        onOpenChange={(next: boolean) => {
          if (next) setMonth(selected ?? firstDay);
          setOpen(next);
        }}
      >
        <Trigger asChild>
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
        </Trigger>
        {compact ? (
          <DialogContent
            aria-describedby={undefined}
            className="w-[min(22rem,calc(100vw-2rem))] p-3"
          >
            <DialogHeader>
              <DialogTitle>{label}</DialogTitle>
            </DialogHeader>
            {picker}
          </DialogContent>
        ) : (
          <PopoverContent className="w-auto p-0" align="end">
            {picker}
          </PopoverContent>
        )}
      </Root>
    </div>
  );
};
