import type { AreaTranslations } from "./types";

/**
 * Shown when a part of the app could not be fetched.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const loading: AreaTranslations = {
  en: {
    loading: {
      partMissing: "This could not be opened. Reload the app and try again.",
    },
  },
  es: {
    loading: {
      partMissing:
        "No se pudo abrir. Vuelve a cargar la aplicación e inténtalo de nuevo.",
    },
  },
  zh: {
    loading: {
      partMissing: "无法打开。请重新加载应用后再试。",
    },
  },
  nl: {
    loading: {
      partMissing:
        "Dit kon niet worden geopend. Laad de app opnieuw en probeer het nog eens.",
    },
  },
  ta: {
    loading: {
      partMissing:
        "இதைத் திறக்க முடியவில்லை. செயலியை மீண்டும் ஏற்றி மறுபடியும் முயலவும்.",
    },
  },
};
