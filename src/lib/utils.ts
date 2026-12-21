import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parse } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number,
  currency: string = "USD",
): string {
  // Normalize -0 or effectively zero values to 0 to prevent -€0.00
  if (Math.abs(amount) < 0.005) {
    amount = 0;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function slugify(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remove non-word chars
    .replace(/[\s_-]+/g, "-") // Replace spaces and underscores with a single dash
    .replace(/^-+|-+$/g, ""); // Remove dashes from start and end
}

/**
 * Turns the date picked in a form ("2026-12-21") into the value we store.
 *
 * `new Date("2026-12-21")` is midnight UTC, which west of UTC is still the
 * evening of the day before, so the transaction showed up a day early. A
 * transaction date is a calendar day, so keep it at local noon: that stays on
 * the same day in any time zone within 12 hours of where it was entered.
 * Anything that is not a plain date (an existing ISO timestamp) is kept as is.
 */
export function toStoredDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date(value).toISOString();
  const [, year, month, day] = match;
  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    12,
  ).toISOString();
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The same calendar day at local noon, which no zone within 12 hours moves. */
export function atLocalNoon(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}

/**
 * Reads a stored date. A plain "2026-12-21" (older schedules, and what the API
 * accepts) is that calendar day, not midnight UTC, which west of UTC is the
 * evening before. Anything else is a timestamp and is read as one.
 */
export function parseStoredDate(value: string): Date {
  const match = DATE_ONLY.exec(value);
  if (!match) return new Date(value);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
}

export function formatDateToYYYYMMDD(date: Date | string): string {
  // Already the day itself: going through Date would shift it west of UTC.
  if (typeof date === "string" && DATE_ONLY.test(date)) return date;
  const dateObj = typeof date === "string" ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return "";
  return format(dateObj, "yyyy-MM-dd");
}

export function formatDateToDDMMYYYY(date: Date | string): string {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return "";
  return format(dateObj, "dd/MM/yyyy");
}

export function parseDateFromDDMMYYYY(dateString: string): Date {
  // Parses date string like '31/12/2023' into a Date object
  return parse(dateString, "dd/MM/yyyy", new Date());
}
