import { addDays, format, parseISO } from "date-fns";

/** The day after a stored "yyyy-MM-dd". */
export const dayAfter = (day: string) =>
  format(addDays(parseISO(day), 1), "yyyy-MM-dd");
