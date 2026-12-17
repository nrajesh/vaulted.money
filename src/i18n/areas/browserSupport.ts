import type { AreaTranslations } from "./types";

/** The extra line for Brave. Machine-written for es, zh, nl and ta: ask a native speaker to review. */
export const browserSupport: AreaTranslations = {
  en: {
    browserSupport: {
      braveHint:
        "Brave has this switched off. Turn it on at {{flag}}, then relaunch Brave.",
    },
  },
  es: {
    browserSupport: {
      braveHint:
        "Brave lo tiene desactivado. Actívalo en {{flag}} y reinicia Brave.",
    },
  },
  zh: {
    browserSupport: {
      braveHint:
        "Brave 默认关闭了此功能。请在 {{flag}} 中开启，然后重新启动 Brave。",
    },
  },
  nl: {
    browserSupport: {
      braveHint:
        "Brave heeft dit uitgezet. Zet het aan via {{flag}} en start Brave opnieuw.",
    },
  },
  ta: {
    browserSupport: {
      braveHint:
        "Brave இதை முடக்கியுள்ளது. {{flag}} இல் இயக்கி, Brave ஐ மீண்டும் தொடங்குங்கள்.",
    },
  },
};
