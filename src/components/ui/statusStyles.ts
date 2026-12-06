import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";

/**
 * The one look for messages, whether a pop-up (toast) or an inline alert:
 * errors red, warnings yellow, info blue (white in dark mode), success green.
 * Each pair of text and background is chosen to pass 4.5:1 in both themes, and
 * every kind also has its own icon so colour is never the only signal.
 *
 * Tailwind only generates classes it can read in the source, so the strings are
 * written out in full here (no building them from parts).
 */
export type StatusKind = "error" | "warning" | "info" | "success";

export const statusClasses: Record<StatusKind, string> = {
  error:
    "border-red-300 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950 dark:text-red-100",
  warning:
    "border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-600 dark:bg-amber-950 dark:text-amber-100",
  info: "border-blue-300 bg-blue-50 text-blue-900 dark:border-white/70 dark:bg-slate-950 dark:text-white",
  success:
    "border-green-300 bg-green-50 text-green-900 dark:border-green-700 dark:bg-green-950 dark:text-green-100",
};

export const statusIcons = {
  error: CircleAlert,
  warning: TriangleAlert,
  info: Info,
  success: CircleCheck,
} as const;
