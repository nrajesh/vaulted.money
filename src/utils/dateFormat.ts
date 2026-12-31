/**
 * Formats a date for display in the app language, e.g. "28 Oct 2026" in
 * English-GB, "28 oct 2026" in Spanish. date-fns' `format` always prints
 * English month names, which would sit oddly in a translated screen.
 */
export function formatDisplayDate(
  value: string | number | Date,
  language: string,
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(language, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    // An unknown custom language code: fall back to the browser default.
    return new Intl.DateTimeFormat(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  }
}

/** A day as a list heading: "Tue, 29 Dec 2026". */
export function formatDayHeading(day: string, language: string): string {
  const date = new Date(`${day.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  };
  try {
    return new Intl.DateTimeFormat(language, options).format(date);
  } catch {
    return new Intl.DateTimeFormat(undefined, options).format(date);
  }
}

const monthYear = (date: Date, language: string, withYear: boolean) => {
  const options: Intl.DateTimeFormatOptions = withYear
    ? { month: "short", year: "numeric" }
    : { month: "short" };
  try {
    return new Intl.DateTimeFormat(language, options).format(date);
  } catch {
    return new Intl.DateTimeFormat(undefined, options).format(date);
  }
};

/**
 * A short period label that always says the year, small enough for the middle
 * of a donut: "Dec 2026" for one month, "Jan – Dec 2026" within a year and
 * "Dec 2021 – Dec 2026" across years. (Month names alone read "Dec – Dec" for
 * a five-year range.)
 */
export function formatCompactPeriod(
  from: Date,
  to: Date,
  language: string,
): string {
  if (
    Number.isNaN(from.getTime()) ||
    Number.isNaN(to.getTime()) ||
    to.getTime() < from.getTime()
  ) {
    return "";
  }
  const sameYear = from.getFullYear() === to.getFullYear();
  const sameMonth = sameYear && from.getMonth() === to.getMonth();
  if (sameMonth) return monthYear(to, language, true);
  return `${monthYear(from, language, !sameYear)} – ${monthYear(to, language, true)}`;
}

/** A whole month in the app language: "December 2026", "diciembre de 2026". */
export function formatMonthYear(date: Date, language: string): string {
  const options: Intl.DateTimeFormatOptions = {
    month: "long",
    year: "numeric",
  };
  try {
    return new Intl.DateTimeFormat(language, options).format(date);
  } catch {
    return new Intl.DateTimeFormat(undefined, options).format(date);
  }
}
