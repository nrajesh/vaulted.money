/**
 * Keeps a pie or donut readable when there are dozens of categories or payees:
 * the biggest ones get a slice each and the rest are added up into one "Other"
 * slice. Used by the Charts screen's pie and by the breakdown table under it,
 * so the slices, the colours and the totals always agree.
 */

/** Largest number of named slices; "Other" comes on top of these. */
export const MAX_NAMED_SLICES = 8;
/** A slice smaller than this share of the total is folded into "Other". */
export const MIN_SLICE_SHARE = 0.02;

/**
 * Stands for the "Other" slice in a selection (the screen holds the selected
 * name as a string). It cannot be a real name, which is never wrapped like this.
 */
export const OTHER_SLICE = "⁣other⁣";

/** One colour per named slice, so no two visible slices ever share one. */
export const PIE_COLORS = [
  "#6366f1", // indigo
  "#ec4899", // pink
  "#22c55e", // green
  "#f59e0b", // amber
  "#06b6d4", // cyan
  "#8b5cf6", // violet
  "#ef4444", // red
  "#14b8a6", // teal
  "#3b82f6", // blue (only used when a lone leftover is kept as its own slice)
];

/** "Other" is neutral on purpose: it is a pile, not a thing. */
export const OTHER_COLOR = "#64748b"; // slate-500

export interface PieItem {
  name: string;
  amount: number;
}

export interface PieSlices<T extends PieItem> {
  /** What the chart draws, biggest first, "Other" last. */
  slices: (PieItem & { isOther?: boolean })[];
  /** The items folded into "Other" (empty when nothing was). */
  others: T[];
}

/**
 * `items` must be sorted biggest first. A lone leftover stays as its own
 * slice: an "Other" holding one thing says less than the thing itself.
 */
export function groupSmallSlices<T extends PieItem>(
  items: T[],
  otherLabel: string,
): PieSlices<T> {
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const keep = (item: T, index: number) =>
    index < MAX_NAMED_SLICES &&
    (total <= 0 || item.amount / total >= MIN_SLICE_SHARE);

  let named = items.filter(keep);
  let others = items.filter((item, index) => !keep(item, index));

  if (others.length === 1) {
    named = items;
    others = [];
  }
  if (others.length === 0) {
    return { slices: named.map((i) => ({ ...i })), others };
  }
  return {
    slices: [
      ...named.map((i) => ({ ...i })),
      {
        name: otherLabel,
        amount: others.reduce((sum, item) => sum + item.amount, 0),
        isOther: true,
      },
    ],
    others,
  };
}

/** Colour for the slice at `index` (an "Other" slice is always grey). */
export function sliceColor(index: number, isOther?: boolean): string {
  return isOther ? OTHER_COLOR : PIE_COLORS[index % PIE_COLORS.length];
}
