/**
 * Colours for chart series that have no meaning of their own (the sub-
 * categories of a stacked bar). Each is clearly a different hue, not a shade of
 * the last one, and each reaches 3:1 (WCAG 1.4.11) against both the light page
 * (white) and the dark page (#020817), so a bar is visible in either theme.
 * The order alternates warm and cool so neighbouring bars never look alike.
 * `seriesColors.test.ts` measures all of this.
 */
export const SERIES_COLORS = [
  "#0072b2", // blue
  "#d55e00", // vermilion
  "#009e73", // bluish green
  "#cc79a7", // pink
  "#b8860b", // dark gold
  "#8a4fb0", // purple
  "#d6336c", // raspberry
  "#7c9a00", // olive
  "#8c6d46", // brown
  "#6b7280", // grey
] as const;
