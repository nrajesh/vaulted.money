import * as React from "react";

/** Longer than the gap between the two presses of a double click. */
const DOUBLE_CLICK_MS = 500;

/**
 * For a window that opens on a single click: someone who double clicks would
 * otherwise press outside it a moment later and close it again. Pass the
 * result to `onPointerDownOutside`.
 */
export const useIgnoreDoubleClickClose = (isOpen: boolean) => {
  const openedAt = React.useRef(0);
  React.useLayoutEffect(() => {
    if (isOpen) openedAt.current = Date.now();
  }, [isOpen]);
  return React.useCallback((event: Event) => {
    if (Date.now() - openedAt.current < DOUBLE_CLICK_MS) event.preventDefault();
  }, []);
};
