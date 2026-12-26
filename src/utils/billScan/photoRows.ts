import { textRows } from "./textRows";

interface Point {
  x: number;
  y: number;
}

/** One run of text: the middles of its two ends in pixels, y upwards. */
export interface PhotoPiece {
  text: string;
  left: Point;
  right: Point;
  height: number;
}

/**
 * Puts the pieces the photo reader found back into rows, so "TOTAL" and
 * its figure at the far side of the bill share a line. A photo is rarely
 * straight: over the width of a receipt a small tilt lifts the figure by a
 * whole line, so the tilt of the print itself is taken out first.
 */
export const rowsFromPhoto = (pieces: PhotoPiece[]): string[] => {
  // The middle tilt, counted by length: short pieces say little about it.
  const tilts = pieces
    .map(({ left, right }) => ({
      tilt: (right.y - left.y) / Math.max(1, right.x - left.x),
      length: Math.max(0, right.x - left.x),
    }))
    .sort((a, b) => a.tilt - b.tilt);
  const half = tilts.reduce((sum, each) => sum + each.length, 0) / 2;
  let passed = 0;
  const tilt = tilts.find((each) => (passed += each.length) >= half)?.tilt ?? 0;

  return textRows(
    pieces.map(({ text, left, right, height }) => ({
      text,
      x: left.x,
      // The middle of the piece, moved to where it would be without the tilt.
      y: (left.y + right.y) / 2 - ((left.x + right.x) / 2) * tilt,
      height,
    })),
  );
};
