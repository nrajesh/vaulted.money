import type { AreaTranslations } from "./types";

/** The extra line for Brave. Machine-written for es, zh, nl and ta: ask a native speaker to review. */
export const browserSupport: AreaTranslations = {
  en: {
    browserSupport: {
      braveHint:
        "Brave has this switched off. Turn it on at {{flag}}, then relaunch Brave.",
      otherHint:
        "This browser does not offer it at all. Use Chrome, Edge or the desktop app.",
    },
  },
  es: {
    browserSupport: {
      braveHint:
        "Brave lo tiene desactivado. Actívalo en {{flag}} y reinicia Brave.",
      otherHint:
        "Este navegador no lo ofrece. Usa Chrome, Edge o la app de escritorio.",
    },
  },
  zh: {
    browserSupport: {
      braveHint:
        "Brave 默认关闭了此功能。请在 {{flag}} 中开启，然后重新启动 Brave。",
      otherHint: "此浏览器不支持该功能。请使用 Chrome、Edge 或桌面应用。",
    },
  },
  nl: {
    browserSupport: {
      braveHint:
        "Brave heeft dit uitgezet. Zet het aan via {{flag}} en start Brave opnieuw.",
      otherHint:
        "Deze browser biedt dit niet aan. Gebruik Chrome, Edge of de desktop-app.",
    },
  },
  ta: {
    browserSupport: {
      braveHint:
        "Brave இதை முடக்கியுள்ளது. {{flag}} இல் இயக்கி, Brave ஐ மீண்டும் தொடங்குங்கள்.",
      otherHint:
        "இந்த உலாவி இதை வழங்கவில்லை. Chrome, Edge அல்லது டெஸ்க்டாப் செயலியைப் பயன்படுத்துங்கள்.",
    },
  },
};
