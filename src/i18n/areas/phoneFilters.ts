import type { AreaTranslations } from "./types";

/**
 * The phone Filters button and its sheet (space audit F2): one button next to
 * the search box on Transactions, Overview, Charts, Reports and Scheduled transactions.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const phoneFilters: AreaTranslations = {
  en: {
    filters: {
      phone: {
        button: "Filters",
        buttonApplied_one: "Filters, {{count}} applied",
        buttonApplied_other: "Filters, {{count}} applied",
        title: "Filters",
        reset: "Reset filters",
        done: "Done",
        backToPrevious: "Back to previous filters",
      },
    },
  },
  es: {
    filters: {
      phone: {
        button: "Filtros",
        buttonApplied_one: "Filtros, {{count}} aplicado",
        buttonApplied_other: "Filtros, {{count}} aplicados",
        title: "Filtros",
        reset: "Restablecer filtros",
        done: "Listo",
        backToPrevious: "Volver a los filtros anteriores",
      },
    },
  },
  zh: {
    filters: {
      phone: {
        button: "筛选",
        buttonApplied_one: "筛选，已应用 {{count}} 项",
        buttonApplied_other: "筛选，已应用 {{count}} 项",
        title: "筛选",
        reset: "重置筛选",
        done: "完成",
        backToPrevious: "返回之前的筛选",
      },
    },
  },
  nl: {
    filters: {
      phone: {
        button: "Filters",
        buttonApplied_one: "Filters, {{count}} actief",
        buttonApplied_other: "Filters, {{count}} actief",
        title: "Filters",
        reset: "Filters opnieuw instellen",
        done: "Klaar",
        backToPrevious: "Terug naar de vorige filters",
      },
    },
  },
  ta: {
    filters: {
      phone: {
        button: "வடிகட்டிகள்",
        buttonApplied_one: "வடிகட்டிகள், {{count}} பயன்பாட்டில்",
        buttonApplied_other: "வடிகட்டிகள், {{count}} பயன்பாட்டில்",
        title: "வடிகட்டிகள்",
        reset: "வடிகட்டிகளை மீட்டமை",
        done: "முடிந்தது",
        backToPrevious: "முந்தைய வடிகட்டிகளுக்குத் திரும்பு",
      },
    },
  },
};
