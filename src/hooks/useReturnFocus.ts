import * as React from "react";

/**
 * Sends focus back to where it was when a dialog or sheet opened.
 *
 * Radix does this only for windows opened with its own Trigger. Most windows
 * here open from a plain button that sets state, so when they closed (Escape
 * included) focus dropped to the page body and a keyboard user lost their
 * place. Spread the result onto the window's content; handlers you pass in
 * still run first and can cancel the return with `preventDefault()`.
 */
export function useReturnFocus(
  onOpenAutoFocus?: (event: Event) => void,
  onCloseAutoFocus?: (event: Event) => void,
) {
  const opener = React.useRef<HTMLElement | null>(null);

  const handleOpen = React.useCallback(
    (event: Event) => {
      // Runs before focus moves into the window, so this is still the opener.
      const active = document.activeElement;
      opener.current =
        active instanceof HTMLElement && active !== document.body
          ? active
          : null;
      onOpenAutoFocus?.(event);
    },
    [onOpenAutoFocus],
  );

  const handleClose = React.useCallback(
    (event: Event) => {
      onCloseAutoFocus?.(event);
      if (event.defaultPrevented) return;
      const target = opener.current;
      opener.current = null;
      if (target?.isConnected) {
        event.preventDefault();
        target.focus();
      }
    },
    [onCloseAutoFocus],
  );

  return { onOpenAutoFocus: handleOpen, onCloseAutoFocus: handleClose };
}
