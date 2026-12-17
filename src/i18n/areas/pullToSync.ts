import type { AreaTranslations } from "./types";

/**
 * Pull down to sync: the three short messages. Machine-written for es, zh, nl
 * and ta: ask a native speaker to review.
 */
export const pullToSync: AreaTranslations = {
  en: {
    pullToSync: {
      updated: "Data updated",
      upToDate: "Already up to date",
      failed: "Sync did not finish",
      release: "Release to sync",
      pull: "Pull to sync",
    },
  },
  es: {
    pullToSync: {
      updated: "Datos actualizados",
      upToDate: "Todo al día",
      failed: "No se pudo sincronizar",
      release: "Suelta para sincronizar",
      pull: "Desliza para sincronizar",
    },
  },
  zh: {
    pullToSync: {
      updated: "数据已更新",
      upToDate: "已是最新",
      failed: "同步未完成",
      release: "松开以同步",
      pull: "下拉以同步",
    },
  },
  nl: {
    pullToSync: {
      updated: "Gegevens bijgewerkt",
      upToDate: "Al up-to-date",
      failed: "Synchroniseren mislukt",
      release: "Loslaten om te synchroniseren",
      pull: "Trek om te synchroniseren",
    },
  },
  ta: {
    pullToSync: {
      updated: "தரவு புதுப்பிக்கப்பட்டது",
      upToDate: "ஏற்கனவே புதுப்பித்தது",
      failed: "ஒத்திசைவு முடியவில்லை",
      release: "ஒத்திசைக்க விடுங்கள்",
      pull: "ஒத்திசைக்க இழுக்கவும்",
    },
  },
};
