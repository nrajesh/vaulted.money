import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * How many menu items fit in a row ("priority+" menu): all of them if they
 * fit, otherwise as many as fit beside a menu button that holds the rest.
 * Widths are in pixels; zero widths (nothing measured yet, or jsdom) fit.
 */
export const countFittingItems = ({
  itemWidths,
  gap,
  available,
  menuButtonWidth,
}: {
  itemWidths: number[];
  gap: number;
  available: number;
  menuButtonWidth: number;
}): number => {
  if (itemWidths.every((width) => width === 0)) return itemWidths.length;
  const total =
    itemWidths.reduce((sum, width) => sum + width, 0) +
    gap * Math.max(0, itemWidths.length - 1);
  if (total <= available) return itemWidths.length;

  const room = available - menuButtonWidth;
  let used = 0;
  let count = 0;
  for (const width of itemWidths) {
    const next = used + (count > 0 ? gap : 0) + width;
    if (next > room) break;
    used = next;
    count += 1;
  }
  return count;
};

interface PriorityNavOptions {
  /** The header row the menu shares with the elements in `besideRefs`. */
  rowRef: RefObject<HTMLElement | null>;
  /** Elements that keep their width in the row (the logo, the buttons). */
  besideRefs: RefObject<HTMLElement | null>[];
  /** The menu button, which is left out of the buttons' width when shown. */
  menuButtonRef: RefObject<HTMLElement | null>;
  /** An invisible copy of every item, measured for its natural width. */
  measureRef: RefObject<HTMLElement | null>;
  itemCount: number;
  /** Space between items, and the pill's own padding and border. */
  gap: number;
  chrome: number;
  /** The menu button's width plus the gap before it, while it is hidden. */
  menuButtonSpace: number;
  /** Measure again when this changes (the language). */
  remeasureKey: string;
}

/**
 * Keeps the homepage menu on one line in every language: items that do not
 * fit move into the menu button. Translations differ a lot in length (Spanish
 * and Dutch labels need about 250px more than English at 1280px), so a fixed
 * breakpoint could not work for all of them.
 */
export const usePriorityNav = ({
  rowRef,
  besideRefs,
  menuButtonRef,
  measureRef,
  itemCount,
  gap,
  chrome,
  menuButtonSpace,
  remeasureKey,
}: PriorityNavOptions): number => {
  const [visibleCount, setVisibleCount] = useState(itemCount);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure) return;

    const update = () => {
      const itemWidths = Array.from(measure.children).map(
        (child) => child.getBoundingClientRect().width,
      );
      const rowGap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const menuButton = menuButtonRef.current;
      const menuButtonShown =
        menuButton !== null && menuButton.getBoundingClientRect().width > 0;
      const beside = besideRefs.reduce(
        (sum, ref) => sum + (ref.current?.getBoundingClientRect().width ?? 0),
        0,
      );
      // The buttons' width without the menu button, so showing it does not
      // feed back into the next measurement.
      const besideWithoutMenu =
        beside - (menuButtonShown ? menuButtonSpace : 0);
      const available =
        row.clientWidth -
        besideWithoutMenu -
        rowGap * besideRefs.length -
        chrome;
      setVisibleCount(
        countFittingItems({
          itemWidths,
          gap,
          available,
          menuButtonWidth: menuButtonSpace,
        }),
      );
    };

    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(row);
    observer.observe(measure);
    let active = true;
    // Labels change width once the web font has loaded.
    void document.fonts?.ready.then(() => {
      if (active) update();
    });
    return () => {
      active = false;
      observer.disconnect();
    };
    // The refs are stable; remeasureKey covers a change of language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remeasureKey, itemCount, gap, chrome, menuButtonSpace]);

  return visibleCount;
};
