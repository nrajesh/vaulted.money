import { useEffect, useSyncExternalStore } from "react";

/**
 * Display settings from the help drawer: text size, high contrast and reduced
 * motion. They are per-device comfort settings (like the OS ones they mirror),
 * so they live in localStorage, guarded because storage can be unavailable.
 *
 * They are applied as attributes on <html> (see globals.css):
 *   data-text-size="large" … "largest"   scales the root font size up to 200%
 *                                        (Default follows the phone's text size)
 *   data-contrast="high"               stronger text, borders and outlines
 *   data-reduce-motion="true"          stops animations and transitions
 */
export type TextSize = "default" | "large" | "larger" | "huge" | "largest";

export interface DisplayPreferences {
  textSize: TextSize;
  highContrast: boolean;
  /** Null means "follow the device setting" (prefers-reduced-motion). */
  reduceMotion: boolean | null;
}

const STORAGE_KEY = "vm.displayPreferences";
const DEFAULTS: DisplayPreferences = {
  textSize: "default",
  highContrast: false,
  reduceMotion: null,
};
const TEXT_SIZES: TextSize[] = [
  "default",
  "large",
  "larger",
  "huge",
  "largest",
];

const listeners = new Set<() => void>();
let cache: DisplayPreferences | null = null;

const parse = (raw: string | null): DisplayPreferences => {
  try {
    const value = JSON.parse(raw ?? "{}") as Partial<DisplayPreferences>;
    return {
      textSize: TEXT_SIZES.includes(value.textSize as TextSize)
        ? (value.textSize as TextSize)
        : DEFAULTS.textSize,
      highContrast: value.highContrast === true,
      reduceMotion:
        typeof value.reduceMotion === "boolean" ? value.reduceMotion : null,
    };
  } catch {
    return DEFAULTS;
  }
};

const read = (): DisplayPreferences => {
  if (cache) return cache;
  try {
    cache = parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    cache = DEFAULTS;
  }
  return cache;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const setDisplayPreferences = (update: Partial<DisplayPreferences>) => {
  cache = { ...read(), ...update };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Applies for this session only.
  }
  listeners.forEach((listener) => listener());
};

/** Clears the in-memory copy so tests start from storage. */
export const resetDisplayPreferencesCache = () => {
  cache = null;
  listeners.forEach((listener) => listener());
};

export const systemPrefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const useDisplayPreferences = () =>
  useSyncExternalStore(subscribe, read, () => DEFAULTS);

/**
 * The phone's text-size setting as a factor of its standard size. Only Apple's
 * web views report it, through the system body font (17px at standard); never
 * below 1 (a Mac reports 13px) and at most 2.
 */
export const systemTextScale = () => {
  if (!window.CSS?.supports?.("font", "-apple-system-body")) return 1;
  const probe = document.createElement("span");
  probe.style.font = "-apple-system-body";
  document.body.appendChild(probe);
  const size = parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return Math.min(2, Math.max(1, size / 17 || 1));
};

/**
 * Applies the stored settings to <html>. Mounted once at the app root so the
 * settings also hold on screens outside the main layout (ledger picker).
 */
export const useApplyDisplayPreferences = () => {
  const preferences = useDisplayPreferences();
  useEffect(() => {
    const root = document.documentElement;
    const followPhone = () => {
      const scale = preferences.textSize === "default" ? systemTextScale() : 1;
      root.style.fontSize = scale > 1 ? `${Math.round(scale * 100)}%` : "";
      // From 150% a phone row no longer fits side by side (see globals.css).
      root.toggleAttribute(
        "data-huge-text",
        scale >= 1.5 ||
          preferences.textSize === "huge" ||
          preferences.textSize === "largest",
      );
    };
    if (preferences.textSize === "default") {
      root.removeAttribute("data-text-size");
    } else {
      root.setAttribute("data-text-size", preferences.textSize);
    }
    followPhone();
    // The setting may have changed while the app was in the background.
    document.addEventListener("visibilitychange", followPhone);
    if (preferences.highContrast) root.setAttribute("data-contrast", "high");
    else root.removeAttribute("data-contrast");
    // When following the device, CSS handles prefers-reduced-motion itself.
    if (preferences.reduceMotion === null) {
      root.removeAttribute("data-reduce-motion");
    } else {
      root.setAttribute("data-reduce-motion", String(preferences.reduceMotion));
    }
    return () => document.removeEventListener("visibilitychange", followPhone);
  }, [preferences]);
};

export const DisplayPreferencesApplier = () => {
  useApplyDisplayPreferences();
  return null;
};
