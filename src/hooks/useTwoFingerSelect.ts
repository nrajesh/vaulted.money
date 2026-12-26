import { useEffect } from "react";

/**
 * Two fingers dragged down (or up) a list select every row they pass, as in
 * Mail and Files. Works on any element marked `data-select-row` that holds a
 * checkbox, so no list needs its own handler. One finger still scrolls, and a
 * pinch is left to the browser.
 */
const ROW = "[data-select-row]";
/** Fingers moving apart or together by more than this are pinching. */
const PINCH = 50;

type Point = { clientX: number; clientY: number };
const middle = (a: Point, b: Point) => ({
  x: (a.clientX + b.clientX) / 2,
  y: (a.clientY + b.clientY) / 2,
});
const spread = (a: Point, b: Point) =>
  Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

export const useTwoFingerSelect = () => {
  useEffect(() => {
    // The first row by its place in the list: ticking it may redraw the rows.
    let start: { index: number; spread: number; y: number } | null = null;

    const rows = () => Array.from(document.querySelectorAll(ROW));
    const indexAt = (event: TouchEvent) => {
      const { x, y } = middle(event.touches[0], event.touches[1]);
      const row = document.elementFromPoint(x, y)?.closest(ROW);
      return row ? rows().indexOf(row) : -1;
    };
    const onStart = (event: TouchEvent) => {
      start =
        event.touches.length === 2
          ? {
              // -1 when the fingers land between cards: the first row they
              // reach then starts the range.
              index: indexAt(event),
              spread: spread(event.touches[0], event.touches[1]),
              y: middle(event.touches[0], event.touches[1]).y,
            }
          : null;
    };
    const onMove = (event: TouchEvent) => {
      if (!start || event.touches.length !== 2) return;
      const [a, b] = [event.touches[0], event.touches[1]];
      if (Math.abs(spread(a, b) - start.spread) > PINCH) {
        start = null;
        return;
      }
      // A resting pair of fingers selects nothing.
      if (Math.abs(middle(a, b).y - start.y) < 12) return;
      // The drag is ours: without this the list scrolls under the fingers.
      event.preventDefault();
      const to = indexAt(event);
      if (to < 0) return;
      if (start.index < 0) start.index = to;
      const [first, last] = [start.index, to].sort((x, y) => x - y);
      for (const passed of rows().slice(first, last + 1)) {
        passed
          .querySelector<HTMLElement>(
            '[role="checkbox"][aria-checked="false"]:not(:disabled)',
          )
          ?.click();
      }
    };
    const onEnd = () => {
      start = null;
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onEnd);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, []);
};
