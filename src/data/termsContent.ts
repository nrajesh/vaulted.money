/**
 * The structure of the Terms of use page. The words live in
 * `src/i18n/areas/termsOfUse.ts` (five languages); this file only lists which
 * text keys make up each section, so the page and its test read one list.
 *
 * Plain data only: no React, no aliased imports.
 */

/** ISO date the terms were last changed. Shown in the reader's language. */
export const TERMS_LAST_UPDATED = "2026-12-17";

export type TermsSection = {
  id: string;
  /** Text keys for the points, in reading order. */
  points: string[];
};

const section = (id: string, count: number): TermsSection => ({
  id,
  points: Array.from(
    { length: count },
    (_, i) => `terms.sections.${id}.p${i + 1}`,
  ),
});

export const termsSummaryKeys = [
  "terms.summary.p1",
  "terms.summary.p2",
  "terms.summary.p3",
  "terms.summary.p4",
  "terms.summary.p5",
];

export const termsSections: TermsSection[] = [
  section("asIs", 3),
  section("backups", 4),
  section("access", 3),
  section("liability", 3),
  section("advice", 2),
  section("who", 2),
];
