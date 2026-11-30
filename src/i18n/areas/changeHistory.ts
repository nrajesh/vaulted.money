import type { AreaTranslations } from "./types";

/**
 * Change history of bulk actions, and the categorize messages added with it.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const changeHistory: AreaTranslations = {
  en: {
    changeHistory: {
      view: "View changes",
      linked: "Linked {{count}} transfer pairs.",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied:
            "Categorized {{count}} transactions from your history.",
          retry: "Retry",
        },
      },
    },
  },
  es: {
    changeHistory: {
      view: "Ver cambios",
      linked: "Se vincularon {{count}} pares de transferencias.",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied:
            "Se categorizaron {{count}} transacciones a partir de tu historial.",
          retry: "Reintentar",
        },
      },
    },
  },
  zh: {
    changeHistory: {
      view: "查看更改",
      linked: "已关联 {{count}} 对转账。",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied: "已根据历史记录分类 {{count}} 笔交易。",
          retry: "重试",
        },
      },
    },
  },
  nl: {
    changeHistory: {
      view: "Wijzigingen bekijken",
      linked: "{{count}} overboekingsparen gekoppeld.",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied:
            "{{count}} transacties gecategoriseerd op basis van je geschiedenis.",
          retry: "Opnieuw proberen",
        },
      },
    },
  },
  ta: {
    changeHistory: {
      view: "மாற்றங்களைக் காண்க",
      linked: "{{count}} பரிமாற்ற இணைகள் இணைக்கப்பட்டன.",
    },
    transactions: {
      toasts: {
        categorizationFailed: {
          historyApplied:
            "உங்கள் வரலாற்றிலிருந்து {{count}} பரிவர்த்தனைகள் வகைப்படுத்தப்பட்டன.",
          retry: "மீண்டும் முயல்",
        },
      },
    },
  },
};
