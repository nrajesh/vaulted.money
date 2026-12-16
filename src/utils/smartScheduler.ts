import { Transaction, ScheduledTransaction } from "@/types/dataProvider";
import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  getDate,
  getDaysInMonth,
  subYears,
} from "date-fns";
import { v4 as uuidv4 } from "uuid";

/** A suggestion plus how sure the detector is (0 to 1). */
export interface DetectedSchedule extends ScheduledTransaction {
  confidence: number;
}

/** Suggestions at or above this score start ticked; the rest start unticked. */
export const LIKELY_CONFIDENCE = 0.8;

interface PeriodRule {
  /** Stored frequency. "2w" and "3m" are the app's custom repeat codes. */
  frequency: string;
  /** Allowed gap between two occurrences, in days (inclusive). */
  minGap: number;
  maxGap: number;
  /** Occurrences needed before the pattern counts. */
  minOccurrences: number;
}

// Ordered from shortest to longest. Bands do not overlap, so a gap belongs to
// at most one rule. Monthly is 27 to 34 days to cover 28 to 31 day months
// plus a weekend shift.
const PERIODS: PeriodRule[] = [
  { frequency: "Weekly", minGap: 6, maxGap: 8, minOccurrences: 5 },
  { frequency: "2w", minGap: 12, maxGap: 16, minOccurrences: 5 },
  { frequency: "Monthly", minGap: 27, maxGap: 34, minOccurrences: 4 },
  { frequency: "3m", minGap: 84, maxGap: 98, minOccurrences: 3 },
];
const YEARLY: PeriodRule = {
  frequency: "Yearly",
  minGap: 350,
  maxGap: 380,
  minOccurrences: 2,
};

/** Share of gaps that must fall in the period's band. */
const MIN_REGULARITY = 0.7;

// Largest allowed spread of the amount (standard deviation / mean), by kind
// of category. Bills and income vary more, but never without limit.
const CV_STRICT = 0.05; // shopping, food: only subscription-like repeats
const CV_NORMAL = 0.2;
const CV_RELAXED = 0.75;

const STRICT_WORDS = ["shop", "food", "grocer", "dining", "restaurant"];
const RELAXED_WORDS = [
  "investment",
  "financial",
  "bill",
  "utilit",
  "rent",
  "mortgage",
  "income",
  "salary",
  "transfer",
  "insurance",
  "loan",
];

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const maxCvFor = (category: string): number => {
  const lower = category.toLowerCase();
  if (RELAXED_WORDS.some((w) => lower.includes(w))) return CV_RELAXED;
  if (STRICT_WORDS.some((w) => lower.includes(w))) return CV_STRICT;
  return CV_NORMAL;
};

const sameText = (a?: string | null, b?: string | null) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

interface PeriodMatch {
  rule: PeriodRule;
  /** Share of gaps inside the band, 0 to 1. */
  regularity: number;
}

/**
 * Finds the repeat period the dates follow, or null. Every rule is judged on
 * how regular the gaps are, not on their average: gaps of 5 and 55 days
 * average 30 but are not monthly.
 */
const matchPeriod = (
  dates: Date[],
  rules: PeriodRule[],
): PeriodMatch | null => {
  const gaps: number[] = [];
  for (let i = 1; i < dates.length; i++) {
    const gap = differenceInCalendarDays(dates[i], dates[i - 1]);
    if (gap > 0) gaps.push(gap); // same-day duplicates are not a gap
  }
  if (gaps.length === 0) return null;

  let best: PeriodMatch | null = null;
  for (const rule of rules) {
    if (dates.length < rule.minOccurrences && !isShortMonthlyRun(dates, rule))
      continue;
    const inBand = gaps.filter((g) => g >= rule.minGap && g <= rule.maxGap);
    const regularity = inBand.length / gaps.length;
    if (regularity < MIN_REGULARITY) continue;
    // The typical gap must itself sit in the band, so a few in-band gaps
    // cannot hide a mostly irregular history.
    const typical = median(gaps);
    if (typical < rule.minGap || typical > rule.maxGap) continue;
    if (!best || regularity > best.regularity) best = { rule, regularity };
  }
  return best;
};

/**
 * Three occurrences are enough for a monthly pattern only when they fall in
 * three consecutive calendar months with every gap in the monthly band.
 */
const isShortMonthlyRun = (dates: Date[], rule: PeriodRule): boolean => {
  if (rule.frequency !== "Monthly" || dates.length !== 3) return false;
  for (let i = 1; i < dates.length; i++) {
    const gap = differenceInCalendarDays(dates[i], dates[i - 1]);
    if (gap < rule.minGap || gap > rule.maxGap) return false;
    if (differenceInCalendarMonths(dates[i], dates[i - 1]) !== 1) return false;
  }
  return true;
};

/** The first date after `today` that continues the pattern from `last`. */
const nextOccurrence = (
  last: Date,
  rule: PeriodRule,
  baselineDay: number,
  today: Date,
): Date => {
  const step = (from: Date): Date => {
    switch (rule.frequency) {
      case "Weekly":
        return addDays(from, 7);
      case "2w":
        return addDays(from, 14);
      case "3m":
        return addMonths(from, 3);
      case "Yearly":
        return addYears(from, 1);
      default:
        return addMonths(from, 1);
    }
  };
  const monthBased = ["Monthly", "3m"].includes(rule.frequency);
  let next = new Date(last.getFullYear(), last.getMonth(), last.getDate(), 12);
  // Each step starts from the unclamped month so a 31st does not drift to 28th.
  let guard = 0;
  do {
    next = step(next);
    if (monthBased) {
      const day = Math.min(baselineDay, getDaysInMonth(next));
      next = new Date(next.getFullYear(), next.getMonth(), day, 12);
    }
    guard++;
  } while (next <= today && guard < 1000);
  return next;
};

/**
 * Suggests scheduled transactions from repeating history.
 *
 * Transactions with the same payee, category, sub-category, account and
 * remarks form a group. A group is suggested only when its dates follow
 * weekly, every-2-weeks, monthly, quarterly or yearly spacing (judged by how
 * regular the gaps are), its amounts are consistent for its kind of category,
 * and it is still going (the last payment is recent). Each suggestion carries
 * a confidence score; the screen ticks only the likely ones.
 */
export const detectRecurringPatterns = (
  transactions: Transaction[],
  existingScheduled: ScheduledTransaction[],
  now: Date = new Date(),
): DetectedSchedule[] => {
  const today = now;
  // Monthly and shorter patterns use the last year; a yearly one needs three.
  const oneYearAgo = subYears(today, 1);
  const threeYearsAgo = subYears(today, 3);

  const groups = new Map<string, Transaction[]>();
  transactions.forEach((t) => {
    const when = new Date(t.date);
    // History only: a future-dated entry is not a past payment.
    if (when < threeYearsAgo || differenceInCalendarDays(when, today) > 0)
      return;
    // Amount stays out of the key so varying payments still group together.
    // Remarks stay in so differently labelled subscriptions stay apart.
    const key = [
      t.vendor?.trim(),
      t.category?.trim(),
      t.sub_category?.trim() || "",
      t.account?.trim(),
      (t.remarks || "").trim(),
    ].join("\u0000");
    const list = groups.get(key);
    if (list) list.push(t);
    else groups.set(key, [t]);
  });

  const suggestions: DetectedSchedule[] = [];

  groups.forEach((all, key) => {
    const [vendor, category, subCategory, account] = key.split("\u0000");

    if (!vendor || vendor.toLowerCase() === "unknown") return;

    const alreadyScheduled = existingScheduled.some(
      (s) =>
        sameText(s.vendor, vendor) &&
        sameText(s.account, account) &&
        sameText(s.category, category) &&
        sameText(s.sub_category, subCategory),
    );
    if (alreadyScheduled) return;

    // Oldest first, one payment per calendar day, so duplicate rows neither
    // pad the occurrence count nor skew the amounts.
    const oneADay = (list: Transaction[]) => {
      const seen = new Set<string>();
      return [...list]
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .filter((t) => {
          const d = new Date(t.date);
          const dayKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
          if (seen.has(dayKey)) return false;
          seen.add(dayKey);
          return true;
        });
    };
    const withinYear = oneADay(
      all.filter((t) => new Date(t.date) >= oneYearAgo),
    );
    const longRun = oneADay(all);

    let used = withinYear;
    let match = matchPeriod(
      withinYear.map((t) => new Date(t.date)),
      PERIODS,
    );
    if (!match) {
      used = longRun;
      match = matchPeriod(
        longRun.map((t) => new Date(t.date)),
        [YEARLY],
      );
    }
    if (!match) return;

    const { rule, regularity } = match;
    const dates = used.map((t) => new Date(t.date));
    const lastDate = dates[dates.length - 1];

    // Skip schedules that ended: the last payment should be within two
    // periods (a missed one is allowed) of today.
    const periodDays = (rule.minGap + rule.maxGap) / 2;
    const sinceLast = differenceInCalendarDays(today, lastDate);
    if (sinceLast > periodDays * 2) return;

    // Amounts: one sign only, and a spread that suits the category.
    const amounts = used.map((t) => t.amount);
    const allNegative = amounts.every((a) => a < 0);
    const allPositive = amounts.every((a) => a > 0);
    if (!allNegative && !allPositive) return;
    const magnitudes = amounts.map((a) => Math.abs(a));
    const mean = magnitudes.reduce((a, b) => a + b, 0) / magnitudes.length;
    if (mean === 0) return;
    const variance =
      magnitudes.reduce((sum, a) => sum + (a - mean) ** 2, 0) /
      magnitudes.length;
    const cv = Math.sqrt(variance) / mean;
    const maxCv = maxCvFor(category);
    if (cv > maxCv) return;

    // Confidence: regular gaps, enough history, steady amounts, still active.
    const countScore = Math.min(dates.length / (rule.minOccurrences + 2), 1);
    const amountScore = 1 - cv / maxCv;
    const recencyScore = Math.max(0, 1 - sinceLast / (periodDays * 2));
    const confidence =
      0.4 * regularity +
      0.25 * countScore +
      0.25 * amountScore +
      0.1 * recencyScore;

    // The day of the month the payments usually land on.
    const dayCounts = new Map<number, number>();
    dates.forEach((d) => {
      const day = getDate(d);
      dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
    });
    let baselineDay = getDate(lastDate);
    let topCount = 0;
    dayCounts.forEach((count, day) => {
      if (count > topCount) {
        topCount = count;
        baselineDay = day;
      }
    });

    const nextDate = nextOccurrence(lastDate, rule, baselineDay, today);
    const latest = used[used.length - 1];

    suggestions.push({
      id: `suggested-${uuidv4()}`,
      user_id: used[0].user_id,
      account,
      vendor,
      category,
      sub_category: subCategory || null,
      amount: latest.amount, // latest price, not the average
      currency: used[0].currency,
      date: nextDate.toISOString(),
      frequency: rule.frequency,
      created_at: new Date().toISOString(),
      confidence: Math.round(confidence * 100) / 100,
    });
  });

  return suggestions;
};
