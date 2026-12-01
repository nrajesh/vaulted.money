import { format } from "date-fns";

export interface DuplicateCandidate {
  date: string;
  account?: string | null;
  vendor?: string | null;
  amount: number;
}

const name = (value?: string | null) =>
  (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();

const key = (row: DuplicateCandidate) => {
  const date = new Date(row.date);
  const day = isNaN(date.getTime()) ? row.date : format(date, "yyyy-MM-dd");
  return [
    day,
    name(row.account),
    name(row.vendor),
    Math.round(row.amount * 100),
  ].join("\u0000");
};

/**
 * Positions of the incoming rows that look like transactions already stored:
 * same day, account, payee and amount. Each stored transaction accounts for
 * one incoming row only, so a statement with two identical payments keeps the
 * second when just one is already there. Rows within the file are never
 * compared with each other.
 */
export const findLikelyDuplicates = (
  incoming: DuplicateCandidate[],
  existing: DuplicateCandidate[],
): Set<number> => {
  const available = new Map<string, number>();
  for (const row of existing) {
    const k = key(row);
    available.set(k, (available.get(k) ?? 0) + 1);
  }
  const duplicates = new Set<number>();
  incoming.forEach((row, index) => {
    const k = key(row);
    const left = available.get(k) ?? 0;
    if (left > 0) {
      duplicates.add(index);
      available.set(k, left - 1);
    }
  });
  return duplicates;
};
