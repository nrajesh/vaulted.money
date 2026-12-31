import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parse } from "date-fns";
import { amountDecimals } from "@/hooks/useAmountPreferences";
import { roundTo } from "@/utils/amountEntry";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number,
  currency: string = "USD",
): string {
  const decimals = amountDecimals(currency);
  // Normalize -0 or effectively zero values to 0 to prevent -€0.00
  if (Math.abs(amount) < 0.5 / 10 ** decimals) {
    amount = 0;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/**
 * A worked-out amount with as many decimals as it is shown with: two would
 * drop the last digit of a dinar. Also clears what adding decimals leaves
 * behind (0.1 + 0.2), and never gives minus zero.
 */
export const roundAmount = (amount: number, currency?: string | null) =>
  roundTo(amount, amountDecimals(currency)) || 0;

/** An amount in this device's own writing, with the currency's decimals. */
export function amountText(amount: number, currency: string): string {
  const decimals = amountDecimals(currency);
  return amount.toLocaleString(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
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
 * A transaction belongs to a calendar day, not to a moment. It is saved as
 * text with no time zone, "2026-12-21T12:00:00", so it reads as the same day
 * wherever the device is. A plain day is taken as written; a moment counts as
 * the day it is here. Anything unreadable is returned unchanged.
 */
export function toStoredDate(value: string): string {
  const written =
    /^(\d{4}-\d{2}-\d{2})(?:$|T12:00:00$|T00:00:00(?:\.000)?Z$)/.exec(value);
  if (written) return `${written[1]}T12:00:00`;
  const moment = new Date(value);
  return Number.isNaN(moment.getTime())
    ? value
    : `${format(moment, "yyyy-MM-dd")}T12:00:00`;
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

/**
 * The first moment of a budget's start, end or target day. Older budgets saved
 * the day as midnight in London, which west of there reads as the day before.
 */
export function budgetDay(value: string): Date {
  const day = parseStoredDate(toStoredDate(value));
  return new Date(day.getFullYear(), day.getMonth(), day.getDate());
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
