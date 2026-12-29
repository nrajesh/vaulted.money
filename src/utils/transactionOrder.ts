import type { Transaction } from "@/types/dataProvider";

type Ordered = Pick<Transaction, "id" | "date"> & { created_at?: string };

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const time = (value: string | undefined) => {
  const parsed = value ? new Date(value).getTime() : 0;
  return Number.isNaN(parsed) ? 0 : parsed;
};

/**
 * By day, then by when each entry was saved, then by id so the order never
 * shuffles. A date holds only a day, so without the saved time the entries of
 * one day came out in no order at all. Running balances and every list use
 * this one order, so the balance beside a row always follows from the row
 * below it.
 */
export const oldestFirst = (a: Ordered, b: Ordered) =>
  // The calendar day is read from the stored text, whatever time it carries.
  compare(a.date.slice(0, 10), b.date.slice(0, 10)) ||
  time(a.created_at) - time(b.created_at) ||
  time(a.date) - time(b.date) ||
  compare(a.id, b.id);

/** The latest day on top, and within a day the entry saved last. */
export const newestFirst = (a: Ordered, b: Ordered) => oldestFirst(b, a);
