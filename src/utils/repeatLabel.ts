import type { TFunction } from "i18next";

const NAMED = ["Daily", "Weekly", "Monthly", "Yearly", "One-time"] as const;

/**
 * Words for how often a scheduled transaction repeats, in the app language.
 *
 * Schedules store the repeat as a name ("Weekly") or as a short code such as
 * "2w" (every 2 weeks). The code is for the computer, so screens show it as
 * "Every 2 weeks" instead. Anything else is returned as stored.
 */
export function repeatLabel(frequency: string, t: TFunction): string {
  if ((NAMED as readonly string[]).includes(frequency)) {
    return t(`scheduled.repeat.named.${frequency}`, {
      defaultValue: frequency,
    });
  }
  const match = /^(\d+)([dwmy])$/.exec(frequency);
  if (!match) return frequency;
  const count = parseInt(match[1], 10);
  const defaults: Record<string, [string, string]> = {
    d: ["Every day", "Every {{count}} days"],
    w: ["Every week", "Every {{count}} weeks"],
    m: ["Every month", "Every {{count}} months"],
    y: ["Every year", "Every {{count}} years"],
  };
  const [one, other] = defaults[match[2]];
  return t(`scheduled.repeat.${match[2]}`, {
    count,
    defaultValue_one: one,
    defaultValue_other: other,
  });
}
