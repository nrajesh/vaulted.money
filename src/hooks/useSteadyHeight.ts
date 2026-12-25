import * as React from "react";

/**
 * Keeps a paged list as tall as its last full page, so the page buttons under
 * it stay where they are when a page has fewer rows.
 */
export function useSteadyHeight<T extends HTMLElement>(full: boolean) {
  const ref = React.useRef<T>(null);
  const measured = React.useRef<{ width: number; height: number }>(undefined);

  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.style.minHeight = "";
    if (full) {
      measured.current = {
        width: node.offsetWidth,
        height: node.offsetHeight,
      };
    } else if (measured.current?.width === node.offsetWidth) {
      // A turned or resized screen measures again on its next full page.
      node.style.minHeight = `${measured.current.height}px`;
    }
  });

  return ref;
}
