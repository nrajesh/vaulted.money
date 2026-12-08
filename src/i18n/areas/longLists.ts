import type { AreaTranslations } from "./types";

/**
 * Space audit, batch 4: the status word on a closed Spending insights card on
 * phones ("Over budget", "Near limit"; "On track" reuses budgets.card.onTrack).
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const longLists: AreaTranslations = {
  en: {
    pages: {
      insights: { status: { over: "Over budget", near: "Near limit" } },
    },
  },
  es: {
    pages: {
      insights: {
        status: {
          over: "Por encima del presupuesto",
          near: "Cerca del límite",
        },
      },
    },
  },
  zh: {
    pages: {
      insights: { status: { over: "超出预算", near: "接近上限" } },
    },
  },
  nl: {
    pages: {
      insights: { status: { over: "Boven budget", near: "Bijna op" } },
    },
  },
  ta: {
    pages: {
      insights: {
        status: { over: "பட்ஜெட்டை மீறியது", near: "வரம்புக்கு அருகில்" },
      },
    },
  },
};
