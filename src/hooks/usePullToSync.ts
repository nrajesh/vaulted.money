import { useEffect, useRef, useState } from "react";

/** How far (px) a pull must travel before letting go starts a sync. */
export const PULL_THRESHOLD = 80;
/** The pull stops following the finger here, like the system's own. */
export const PULL_MAX = 120;

/** Pulls with sync off that earn the hint, and the window they must fall in. */
export const IDLE_PULLS_FOR_HINT = 3;
export const IDLE_PULL_WINDOW_MS = 20_000;

/**
 * Records a pull made while sync is off. Returns the recent pulls to keep and
 * whether this one is the third in a short while, which is when to say that
 * sync has to be turned on first (the list then starts over).
 */
export const recordIdlePull = (
  recent: number[],
  now: number,
): { recent: number[]; warn: boolean } => {
  const within = [...recent, now].filter(
    (time) => now - time < IDLE_PULL_WINDOW_MS,
  );
  return within.length >= IDLE_PULLS_FOR_HINT
    ? { recent: [], warn: true }
    : { recent: within, warn: false };
};

/**
 * Whether a gesture that started at (startX, startY) and is now at (x, y)
 * counts as a pull down: mostly vertical and downward. Sideways drags are
 * left to the card swipes.
 */
export const isPullDown = (
  startX: number,
  startY: number,
  x: number,
  y: number,
): boolean => {
  const down = y - startY;
  const across = Math.abs(x - startX);
  return down > 0 && down > across * 2;
};

/**
 * A press that starts here is not a pull: text fields, dialogs and menus
 * scroll or select on their own, and a card marked as swipeable keeps its
 * swipe and long press.
 */
const IGNORED_START =
  "input, textarea, select, [contenteditable='true'], [role='dialog'], [role='menu'], [role='listbox'], [data-swipe-surface], [data-selectable-text]";

/** True when the page or a scrolled container under the finger is not at its top. */
const isScrolledDown = (target: EventTarget | null): boolean => {
  if (window.scrollY > 0) return true;
  let node = target instanceof Element ? target : null;
  while (node && node !== document.body) {
    if (node.scrollTop > 0) return true;
    node = node.parentElement;
  }
  return false;
};

/**
 * Pull down from the top of any screen to sync. Reports how far the pull has
 * gone (for the indicator) and calls `onPull` once the finger lifts past the
 * threshold. It does nothing while `enabled` is false or a sync is `busy`, and
 * a press that begins where the page is already scrolled never counts.
 */
export const usePullToSync = ({
  enabled,
  busy,
  onPull,
}: {
  enabled: boolean;
  busy: boolean;
  onPull: () => void;
}) => {
  const [distance, setDistance] = useState(0);
  const onPullRef = useRef(onPull);
  const busyRef = useRef(busy);
  useEffect(() => {
    onPullRef.current = onPull;
    busyRef.current = busy;
  });

  useEffect(() => {
    if (!enabled) return;
    let start: { x: number; y: number } | null = null;
    let travelled = 0;

    const reset = () => {
      start = null;
      travelled = 0;
      setDistance(0);
    };
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      const target = event.target;
      if (
        event.touches.length !== 1 ||
        busyRef.current ||
        !touch ||
        isScrolledDown(target) ||
        (target instanceof Element && target.closest(IGNORED_START))
      ) {
        start = null;
        return;
      }
      start = { x: touch.clientX, y: touch.clientY };
    };
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!start || !touch) return;
      if (!isPullDown(start.x, start.y, touch.clientX, touch.clientY)) {
        // Sideways, or back up: not a pull any more.
        if (travelled > 0) reset();
        return;
      }
      // The page started to scroll, so this is a scroll, not a pull.
      if (window.scrollY > 0) {
        reset();
        return;
      }
      travelled = Math.min(PULL_MAX, touch.clientY - start.y);
      setDistance(travelled);
    };
    const onEnd = () => {
      const pulled = travelled >= PULL_THRESHOLD;
      reset();
      if (pulled && !busyRef.current) onPullRef.current();
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", reset);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", reset);
    };
  }, [enabled]);

  return distance;
};
