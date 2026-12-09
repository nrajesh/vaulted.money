import type { AreaTranslations } from "./types";

/**
 * Space audit, batch 2: the expandable goal card on Budgets (show and hide the
 * details, "Collapse all") and the Overview Budget status card's "closest to
 * its limit" rows.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const gridsAndCards: AreaTranslations = {
  en: {
    budgets: {
      card: {
        showDetails: "Show details for {{name}}",
        hideDetails: "Hide details for {{name}}",
      },
      page: { collapseAll: "Collapse all" },
    },
    dashboard: {
      budgetStatus: { closest: "Closest to its limit" },
    },
  },
  es: {
    budgets: {
      card: {
        showDetails: "Mostrar detalles de {{name}}",
        hideDetails: "Ocultar detalles de {{name}}",
      },
      page: { collapseAll: "Contraer todo" },
    },
    dashboard: {
      budgetStatus: { closest: "Más cerca de su límite" },
    },
  },
  zh: {
    budgets: {
      card: {
        showDetails: "显示 {{name}} 的详情",
        hideDetails: "隐藏 {{name}} 的详情",
      },
      page: { collapseAll: "全部收起" },
    },
    dashboard: {
      budgetStatus: { closest: "最接近上限" },
    },
  },
  nl: {
    budgets: {
      card: {
        showDetails: "Toon details van {{name}}",
        hideDetails: "Verberg details van {{name}}",
      },
      page: { collapseAll: "Alles inklappen" },
    },
    dashboard: {
      budgetStatus: { closest: "Het dichtst bij de limiet" },
    },
  },
  ta: {
    budgets: {
      card: {
        showDetails: "{{name}} விவரங்களைக் காட்டு",
        hideDetails: "{{name}} விவரங்களை மறை",
      },
      page: { collapseAll: "அனைத்தையும் சுருக்கு" },
    },
    dashboard: {
      budgetStatus: { closest: "வரம்புக்கு மிக அருகில்" },
    },
  },
};
