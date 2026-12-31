import * as React from "react";
import { addMonths, startOfMonth } from "date-fns";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { useIsCompactScreen } from "@/hooks/use-mobile";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

/** A finger has to travel this far to change the month. */
const SWIPE_DISTANCE = 50;

/** The month the calendar opens on: the chosen day's, or today's. */
const openingMonth = (props: CalendarProps): Date => {
  if (props.defaultMonth) return props.defaultMonth;
  const selected = "selected" in props ? props.selected : undefined;
  if (selected instanceof Date) return selected;
  if (selected && "from" in selected && selected.from) return selected.from;
  return new Date();
};

/**
 * The one calendar of the app. The month changes in three ways: the arrows,
 * the month and year lists in the heading, and a swipe (left or up for the
 * next month, right or down for the one before). A phone shows one month,
 * however many the wide layout asks for.
 */
function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  numberOfMonths = 1,
  ...props
}: CalendarProps) {
  const compact = useIsCompactScreen();
  const months = compact ? 1 : numberOfMonths;
  const [ownMonth, setOwnMonth] = React.useState(() => openingMonth(props));
  const month = props.month ?? ownMonth;
  const {
    startMonth = new Date(1990, 0),
    endMonth = new Date(new Date().getFullYear() + 20, 11),
  } = props;

  const showMonth = (next: Date) => {
    if (next < startOfMonth(startMonth) || next > endMonth) return;
    setOwnMonth(next);
    props.onMonthChange?.(next);
  };

  const touch = React.useRef<{ x: number; y: number } | null>(null);
  const swipeTo = (x: number, y: number) => {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const [dx, dy] = [x - from.x, y - from.y];
    const distance = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(distance) < SWIPE_DISTANCE) return;
    showMonth(addMonths(startOfMonth(month), distance < 0 ? 1 : -1));
  };

  const arrow = cn(
    buttonVariants({ variant: "outline" }),
    "touch-target pointer-events-auto h-9 w-9 bg-transparent p-0 aria-disabled:opacity-40",
  );

  return (
    <div
      data-testid="calendar-swipe"
      // The finger changes the month here, so it must not scroll the page.
      className="w-fit touch-none"
      onTouchStart={(event) => {
        // Two fingers are zooming, not swiping.
        const { clientX, clientY } = event.touches[0];
        touch.current =
          event.touches.length === 1 ? { x: clientX, y: clientY } : null;
      }}
      onTouchEnd={(event) => {
        const { clientX, clientY } = event.changedTouches[0];
        swipeTo(clientX, clientY);
      }}
    >
      <DayPicker
        showOutsideDays={showOutsideDays}
        className={cn("p-3", className)}
        captionLayout="dropdown"
        {...props}
        numberOfMonths={months}
        startMonth={startMonth}
        endMonth={endMonth}
        month={month}
        onMonthChange={showMonth}
        classNames={{
          months:
            "relative flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
          month: "space-y-4",
          month_caption: "relative flex h-9 items-center justify-center",
          caption_label:
            "inline-flex items-center gap-1 text-sm font-medium [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:text-muted-foreground",
          dropdowns: "flex items-center gap-0.5",
          // The list itself is invisible and lies over its own label, so a
          // tap opens the phone's own wheel or menu.
          dropdown_root:
            "relative inline-flex h-9 items-center rounded-md px-1.5 hover:bg-muted focus-within:ring-2 focus-within:ring-ring",
          dropdown: "absolute inset-0 h-full w-full cursor-pointer opacity-0",
          // The arrows share the row of the month name. That row comes later
          // in the page and used to lie on top of them, so no tap ever
          // reached an arrow: keep the arrows above it, and let taps between
          // them through to the month and year.
          nav: "pointer-events-none absolute inset-x-0 top-0 z-10 flex h-9 items-center justify-between",
          button_previous: arrow,
          button_next: arrow,
          month_grid: "w-full border-collapse",
          weekdays: "flex w-full",
          weekday:
            "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem] text-center",
          week: "flex w-full mt-2",
          day: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
          day_button: cn(
            buttonVariants({ variant: "ghost" }),
            "h-9 w-9 p-0 font-normal aria-selected:opacity-100",
          ),
          range_end: "day-range-end",
          selected:
            "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
          today: "bg-accent text-accent-foreground",
          outside:
            "day-outside text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30",
          disabled: "text-muted-foreground opacity-50",
          range_middle:
            "aria-selected:bg-accent aria-selected:text-accent-foreground",
          hidden: "invisible",
          ...classNames,
        }}
        components={{
          Chevron: ({ orientation }) => {
            const Icon =
              orientation === "left"
                ? ChevronLeft
                : orientation === "right"
                  ? ChevronRight
                  : ChevronDown;
            return <Icon className="h-4 w-4" />;
          },
        }}
      />
    </div>
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
