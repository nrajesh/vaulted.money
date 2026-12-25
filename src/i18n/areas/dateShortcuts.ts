import type { AreaTranslations } from "./types";

/** One-tap dates in the add transaction window. */
const words = (
  label: string,
  yesterday: string,
  today: string,
  tomorrow: string,
) => ({
  dialogs: { dateShortcuts: { label, yesterday, today, tomorrow } },
});

export const dateShortcutWords: AreaTranslations = {
  en: words("Quick dates", "Yesterday", "Today", "Tomorrow"),
  es: words("Fechas rápidas", "Ayer", "Hoy", "Mañana"),
  zh: words("快捷日期", "昨天", "今天", "明天"),
  nl: words("Snelle data", "Gisteren", "Vandaag", "Morgen"),
  ta: words("விரைவுத் தேதிகள்", "நேற்று", "இன்று", "நாளை"),
};
