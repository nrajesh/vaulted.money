import type { AreaTranslations } from "./types";

/** One-tap dates in the add window, and moving rows to another day. */
const words = (
  [label, yesterday, today, tomorrow]: string[],
  [yesterdayShort, tomorrowShort]: string[],
  [copyToToday, moveToYesterday, moveToToday, moveToTomorrow]: string[],
  [moved, copied, undo]: string[],
) => ({
  dialogs: {
    dateShortcuts: {
      label,
      yesterday,
      today,
      tomorrow,
      yesterdayShort,
      tomorrowShort,
    },
  },
  transactionsTable: {
    copyToToday,
    moveToYesterday,
    moveToToday,
    moveToTomorrow,
    moved,
    copied,
    undoMove: undo,
  },
});

export const dateShortcutWords: AreaTranslations = {
  en: words(
    ["Quick dates", "Yesterday", "Today", "Tomorrow"],
    ["Yest", "Tom"],
    ["Copy to today", "Move to yesterday", "Move to today", "Move to tomorrow"],
    ["Date changed", "Copied to today", "Undo"],
  ),
  es: words(
    ["Fechas rápidas", "Ayer", "Hoy", "Mañana"],
    ["Ayer", "Mañ."],
    ["Copiar a hoy", "Mover a ayer", "Mover a hoy", "Mover a mañana"],
    ["Fecha cambiada", "Copiado a hoy", "Deshacer"],
  ),
  zh: words(
    ["快捷日期", "昨天", "今天", "明天"],
    ["昨天", "明天"],
    ["复制到今天", "移到昨天", "移到今天", "移到明天"],
    ["日期已更改", "已复制到今天", "撤销"],
  ),
  nl: words(
    ["Snelle data", "Gisteren", "Vandaag", "Morgen"],
    ["Gist.", "Morg."],
    ["Kopiëren naar vandaag", "Naar gisteren", "Naar vandaag", "Naar morgen"],
    ["Datum gewijzigd", "Gekopieerd naar vandaag", "Ongedaan maken"],
  ),
  ta: words(
    ["விரைவுத் தேதிகள்", "நேற்று", "இன்று", "நாளை"],
    ["நேற்று", "நாளை"],
    ["இன்றைக்கு நகலெடு", "நேற்றுக்கு மாற்று", "இன்றைக்கு மாற்று", "நாளைக்கு மாற்று"],
    ["தேதி மாற்றப்பட்டது", "இன்றைக்கு நகலெடுக்கப்பட்டது", "செயல்தவிர்"],
  ),
};
