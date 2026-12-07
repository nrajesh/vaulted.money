import type { AreaTranslations } from "./types";

/**
 * The note on the two Overview cards that ignore the filters (Saved per month
 * and Budget status). Machine-written for es, zh, nl and ta: ask a native
 * speaker to review.
 */
export const dashboardScope: AreaTranslations = {
  en: { dashboard: { filtersNote: "Not changed by the filters above." } },
  es: {
    dashboard: { filtersNote: "No cambia con los filtros de arriba." },
  },
  zh: { dashboard: { filtersNote: "不受上方筛选条件影响。" } },
  nl: {
    dashboard: {
      filtersNote: "Wordt niet beïnvloed door de filters hierboven.",
    },
  },
  ta: {
    dashboard: { filtersNote: "மேலே உள்ள வடிப்பான்களால் மாறாது." },
  },
};
