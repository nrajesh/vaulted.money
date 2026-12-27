import { addDays, format, nextMonday, previousFriday } from "date-fns";

export type DateShortcutKind =
  "lastFriday" | "yesterday" | "today" | "tomorrow" | "nextMonday";

/** The days a transaction is most often entered for, oldest first. */
export function dateShortcuts(
  now: Date,
): { kind: DateShortcutKind; date: string }[] {
  const day = (kind: DateShortcutKind, date: Date) => ({
    kind,
    date: format(date, "yyyy-MM-dd"),
  });
  const all = [
    day("yesterday", addDays(now, -1)),
    day("today", now),
    day("tomorrow", addDays(now, 1)),
  ];
  const friday = day("lastFriday", previousFriday(now));
  const monday = day("nextMonday", nextMonday(now));
  if (friday.date !== all[0].date) all.unshift(friday);
  if (monday.date !== all.at(-1)!.date) all.push(monday);
  return all;
}
