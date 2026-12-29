import { useSyncExternalStore } from "react";
import { currencyDecimals } from "@/utils/amountEntry";

/**
 * How amounts are typed (Settings, "Typing amounts"). A habit of the person at
 * this device, like the text size, so it is kept here and never in a backup.
 */
export const DECIMAL_CHOICES = [2, 3, 4] as const;

export interface AmountPreferences {
  /** Typing 1234 gives 12.34. */
  fillDecimals: boolean;
  /** Null follows the currency: 2 for euro, 0 for yen, 3 for dinar. */
  decimals: (typeof DECIMAL_CHOICES)[number] | null;
}

const STORAGE_KEY = "vm.amountPreferences";
const DEFAULTS: AmountPreferences = { fillDecimals: false, decimals: null };

const listeners = new Set<() => void>();
let cache: AmountPreferences | null = null;

const read = (): AmountPreferences => {
  if (cache) return cache;
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "{}",
    ) as Partial<AmountPreferences>;
    cache = {
      fillDecimals: saved.fillDecimals === true,
      decimals: DECIMAL_CHOICES.find((each) => each === saved.decimals) ?? null,
    };
  } catch {
    cache = DEFAULTS;
  }
  return cache;
};

export const setAmountPreferences = (update: Partial<AmountPreferences>) => {
  cache = { ...read(), ...update };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Applies for this session only.
  }
  listeners.forEach((listener) => listener());
};

/** Clears the in-memory copy so tests start from storage. */
export const resetAmountPreferencesCache = () => {
  cache = null;
  listeners.forEach((listener) => listener());
};

export const useAmountPreferences = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => DEFAULTS,
  );

/**
 * Decimals an amount keeps and shows: what the currency needs, or more when the
 * person asks for more. Never fewer, which would round away real money.
 */
export const amountDecimals = (
  currency: string | null | undefined,
  { decimals }: AmountPreferences = read(),
) => Math.max(currencyDecimals(currency), decimals ?? 0);
