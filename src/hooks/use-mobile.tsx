import * as React from "react";

const MOBILE_BREAKPOINT = 768;
const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

/**
 * True on a phone-sized viewport. It asks the same media query the CSS uses
 * (`md:` is 768px), never `window.innerWidth`: the two can disagree for a
 * moment, or for good, while the window is resized or device-emulated. When
 * they did, the header button was shown by the CSS but opened nothing,
 * because the code still believed it was on a desktop.
 */
export function isMobileViewport(): boolean {
  // Some embedded and test environments have no matchMedia.
  if (typeof window.matchMedia !== "function") {
    return window.innerWidth < MOBILE_BREAKPOINT;
  }
  return window.matchMedia(MOBILE_QUERY).matches;
}

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean>(() =>
    isMobileViewport(),
  );

  React.useEffect(() => {
    setIsMobile(isMobileViewport());
    if (typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(MOBILE_QUERY);
    // The event carries the answer; reading the width again here could see
    // the old size.
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}

/**
 * True when a form window should fill the screen: a phone held either way.
 * Width alone misses a phone turned sideways, where the window is wide but
 * too short for buttons at the end of the form.
 */
const COMPACT_QUERY = `${MOBILE_QUERY}, (max-height: 500px)`;

export const useIsCompactScreen = () => useMediaQuery(COMPACT_QUERY);

/** A finger rather than a mouse, or a phone-sized window (see `globals.css`). */
export const useIsTouchScreen = () =>
  useMediaQuery(`(pointer: coarse), ${MOBILE_QUERY}`);

function useMediaQuery(query: string) {
  const read = () =>
    typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : isMobileViewport();
  const [matches, setMatches] = React.useState<boolean>(read);

  React.useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}
