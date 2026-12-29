import { format } from "date-fns";
import { roundAmount } from "@/lib/utils";

export interface DuplicateCandidate {
  date: string;
  account?: string | null;
  vendor?: string | null;
  amount: number;
  currency?: string | null;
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
  const available = new Map<string, DuplicateCandidate[]>();
  for (const row of existing) {
    const k = key(row);
    const same = available.get(k);
    if (same) same.push(row);
    else available.set(k, [row]);
  }
  const duplicates = new Set<number>();
  incoming.forEach((row, index) => {
    const stored = available.get(key(row)) ?? [];
    // Judged by the decimals of the stored currency: an imported row need not
    // name one, and a bank's 3.33 is the same payment as a stored 3.3333.
    const same = stored.findIndex(
      ({ amount, currency }) =>
        roundAmount(amount, currency) === roundAmount(row.amount, currency),
    );
    if (same >= 0) {
      duplicates.add(index);
      stored.splice(same, 1);
    }
  });
  return duplicates;
};
