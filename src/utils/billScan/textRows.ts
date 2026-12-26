/** A piece of text on a PDF page and where it starts. */
export interface PlacedText {
  text: string;
  x: number;
  y: number;
  height: number;
}

/**
 * Puts a page's text back into the rows a person sees (spec 036). pdf.js
 * returns text in drawing order, which for a table is often every label
 * first and every value after, so "Transaction Amount" and "148000.0" would
 * land far apart. Grouping by height on the page and sorting by x puts each
 * label beside its value again: "Transaction Amount  148000.0". Cells are
 * joined with two spaces so a later step can still tell them apart.
 */
export const textRows = (items: PlacedText[]): string[] => {
  const pieces = items
    .filter((item) => item.text.trim())
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: PlacedText[][] = [];
  for (const piece of pieces) {
    // Same row when the middles are within half a line of each other, judged
    // against the nearest piece: a creased bill bends its rows.
    const high = piece.height || 10;
    let best: { row: PlacedText[]; gap: number } | undefined;
    for (const row of rows.slice(-3)) {
      const nearest = row.reduce((a, b) =>
        Math.abs(b.x - piece.x) < Math.abs(a.x - piece.x) ? b : a,
      );
      const gap = Math.abs(nearest.y - piece.y);
      const limit = Math.max(2, Math.min(high, nearest.height || 10) / 2);
      if (gap <= limit && (!best || gap < best.gap)) best = { row, gap };
    }
    if (best) best.row.push(piece);
    else rows.push([piece]);
  }
  return rows.map((row) =>
    row
      .sort((a, b) => a.x - b.x)
      .map((piece) => piece.text.trim())
      .join("  "),
  );
};
