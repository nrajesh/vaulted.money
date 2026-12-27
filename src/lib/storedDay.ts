import type { Table } from "dexie";
import { toStoredDate } from "@/lib/utils";

/*
 * Every transaction and schedule date is saved as its calendar day with no
 * time zone (see toStoredDate), whoever writes it: the app, the Local API, an
 * import or a restored backup.
 */

type Dated = { date?: unknown };

const asDay = (date: unknown) =>
  typeof date === "string" ? toStoredDate(date) : date;

export function keepCalendarDay<T extends object>(table: Table<T>) {
  table.hook("creating", (_key, row) => {
    const dated = row as Dated;
    if (dated.date !== undefined) dated.date = asDay(dated.date);
  });
  table.hook("updating", (changes) => {
    const next = changes as Dated;
    return "date" in next ? { date: asDay(next.date) } : undefined;
  });
}
