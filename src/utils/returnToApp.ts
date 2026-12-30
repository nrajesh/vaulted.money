/**
 * Calls back when the person returns to the app: the tab or phone app is shown
 * again, or its window is clicked into. The desktop app needs the second one.
 * Its window counts as visible all the time (`backgroundThrottling: false`), so
 * with "shown again" alone a computer left open never fetched the changes made
 * on a phone. Leaving is reported too when `onLeave` is given.
 */
export const onReturnToApp = (onReturn: () => void, onLeave?: () => void) => {
  let last = -Infinity;
  const returned = () => {
    // Both events fire on one return; the second adds nothing.
    if (performance.now() - last < 500) return;
    last = performance.now();
    onReturn();
  };
  const onVisibility = () => {
    if (document.visibilityState === "visible") returned();
    else onLeave?.();
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("focus", returned);
  return () => {
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("focus", returned);
  };
};
