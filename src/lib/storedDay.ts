import type { Table } from "dexie";
import {
  atLocalNoon,
  formatDateToYYYYMMDD,
  parseStoredDate,
} from "@/lib/utils";

/*
 * A transaction belongs to a calendar day, but its date is stored as an
 * instant (local noon where it was entered), which shows another day once the
 * device moves more than 12 hours. So the day is stored beside it, and every
 * read that would show another day gives local noon of the stored one instead.
 * Readers never see the extra field.
 */

/** The day a stored date means; none for a value that is already a plain day. */
export function storedDay(date: unknown): string | undefined {
  if (typeof date !== "string" || !date.includes("T")) return undefined;
  // Midnight UTC is how plain days used to be saved: keep the written day.
  if (date.endsWith("T00:00:00.000Z")) return date.slice(0, 10);
  return formatDateToYYYYMMDD(date) || undefined;
}

type Dated = { date?: unknown; day?: string };

export function keepCalendarDay<T extends object>(table: Table<T>) {
  table.hook("creating", (_key, row) => {
    const dated = row as Dated;
    dated.day = storedDay(dated.date);
  });
  table.hook("updating", (changes, _key, row) => {
    const next = changes as Dated;
    if ("date" in next) return { day: storedDay(next.date) };
    // Saving a row read earlier does not carry the day: keep it.
    if ("day" in next && next.day === undefined) {
      return { day: (row as Dated).day };
    }
    return undefined;
  });
  table.hook("reading", (row) => {
    const dated = row as Dated | undefined;
    if (!dated?.day) return row;
    const { day, ...rest } = dated;
    // While the date still shows its day it is left exactly as saved.
    if (formatDateToYYYYMMDD(String(rest.date)) === day) return rest as T;
    return {
      ...rest,
      date: atLocalNoon(parseStoredDate(day)).toISOString(),
    } as T;
  });
}
