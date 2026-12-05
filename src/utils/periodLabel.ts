import type { DateRange } from "react-day-picker";

/**
 * The dates a figure covers, written in the app language ("1 – 31 Dec 2026").
 * Returns null when no date range is chosen, so the caller can say "All dates".
 */
export function formatPeriod(
  range: DateRange | undefined,
  locale: string,
): string | null {
  if (!range?.from) return null;
  const format = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const to = range.to ?? range.from;
  return format.formatRange(range.from, to);
}
