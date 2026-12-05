import type { AreaTranslations } from "./types";

/**
 * Text that was hard-coded in English: the money-flow chart and its phone
 * list, the open-source licences page and the 404 page.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const consistency: AreaTranslations = {
  en: {
    dateRange: {
      pick: "Pick a date",
    },
    ledgerEntry: {
      lastAccessedNever: "Never",
    },
    sankey: {
      title: "Money flow",
      description:
        "How money moves from income sources through accounts to expense categories.",
      empty:
        "Not enough data to show the money flow. Add more transactions to see it.",
      listIntro: "Biggest flows first",
      flow: "{{from}} to {{to}}",
      showing: "Showing {{shown}} of {{total}} flows",
      transferOut: "Transfer out",
      transferIn: "Transfer in",
    },
    acknowledgments: {
      title: "Open Source Licenses",
      intro:
        "Vaulted Money is built on the work of many open-source projects. The libraries below are bundled in this app under their respective licenses.",
      show: "Show license text",
      hide: "Hide license text",
    },
    notFoundPage: {
      heading: "Page not found",
      back: "Return to Home",
    },
  },
  es: {
    dateRange: {
      pick: "Elige una fecha",
    },
    ledgerEntry: {
      lastAccessedNever: "Nunca",
    },
    sankey: {
      title: "Flujo de dinero",
      description:
        "Cómo se mueve el dinero desde las fuentes de ingresos, a través de las cuentas, hasta las categorías de gasto.",
      empty:
        "No hay datos suficientes para mostrar el flujo de dinero. Añade más transacciones para verlo.",
      listIntro: "Primero los flujos más grandes",
      flow: "{{from}} a {{to}}",
      showing: "Mostrando {{shown}} de {{total}} flujos",
      transferOut: "Transferencia saliente",
      transferIn: "Transferencia entrante",
    },
    acknowledgments: {
      title: "Licencias de código abierto",
      intro:
        "Vaulted Money se apoya en el trabajo de muchos proyectos de código abierto. Las bibliotecas siguientes están incluidas en esta app bajo sus respectivas licencias.",
      show: "Mostrar el texto de la licencia",
      hide: "Ocultar el texto de la licencia",
    },
    notFoundPage: {
      heading: "Página no encontrada",
      back: "Volver al inicio",
    },
  },
  zh: {
    dateRange: {
      pick: "选择日期",
    },
    ledgerEntry: {
      lastAccessedNever: "从未",
    },
    sankey: {
      title: "资金流向",
      description: "资金如何从收入来源经过各账户流向支出分类。",
      empty: "数据不足，无法显示资金流向。请添加更多交易。",
      listIntro: "金额最大的流向排在前面",
      flow: "{{from}} → {{to}}",
      showing: "显示 {{total}} 条流向中的 {{shown}} 条",
      transferOut: "转出",
      transferIn: "转入",
    },
    acknowledgments: {
      title: "开源许可证",
      intro:
        "Vaulted Money 建立在许多开源项目的成果之上。以下库按各自的许可证包含在本应用中。",
      show: "显示许可证文本",
      hide: "隐藏许可证文本",
    },
    notFoundPage: {
      heading: "找不到页面",
      back: "返回首页",
    },
  },
  nl: {
    dateRange: {
      pick: "Kies een datum",
    },
    ledgerEntry: {
      lastAccessedNever: "Nooit",
    },
    sankey: {
      title: "Geldstroom",
      description:
        "Hoe geld van inkomstenbronnen via rekeningen naar uitgavencategorieën stroomt.",
      empty:
        "Niet genoeg gegevens om de geldstroom te tonen. Voeg meer transacties toe.",
      listIntro: "Grootste stromen eerst",
      flow: "{{from}} naar {{to}}",
      showing: "{{shown}} van {{total}} stromen getoond",
      transferOut: "Overboeking uit",
      transferIn: "Overboeking in",
    },
    acknowledgments: {
      title: "Open-sourcelicenties",
      intro:
        "Vaulted Money is gebouwd op het werk van veel open-sourceprojecten. De bibliotheken hieronder zijn onder hun eigen licenties in deze app opgenomen.",
      show: "Licentietekst tonen",
      hide: "Licentietekst verbergen",
    },
    notFoundPage: {
      heading: "Pagina niet gevonden",
      back: "Terug naar start",
    },
  },
  ta: {
    dateRange: {
      pick: "தேதியைத் தேர்ந்தெடுக்கவும்",
    },
    ledgerEntry: {
      lastAccessedNever: "ஒருபோதும் இல்லை",
    },
    sankey: {
      title: "பணப் பாய்வு",
      description:
        "வருமான மூலங்களிலிருந்து கணக்குகள் வழியாக செலவு வகைகளுக்கு பணம் எப்படி நகர்கிறது.",
      empty: "பணப் பாய்வைக் காட்ட போதுமான தரவு இல்லை. மேலும் பரிவர்த்தனைகளைச் சேர்க்கவும்.",
      listIntro: "பெரிய பாய்வுகள் முதலில்",
      flow: "{{from}} இலிருந்து {{to}}",
      showing: "{{total}} பாய்வுகளில் {{shown}} காட்டப்படுகிறது",
      transferOut: "வெளிச்செல்லும் பரிமாற்றம்",
      transferIn: "உள்வரும் பரிமாற்றம்",
    },
    acknowledgments: {
      title: "திறந்த மூல உரிமங்கள்",
      intro:
        "Vaulted Money பல திறந்த மூல திட்டங்களின் பணியின் மீது கட்டப்பட்டுள்ளது. கீழுள்ள நூலகங்கள் அவற்றின் உரிமங்களின் கீழ் இந்த செயலியில் சேர்க்கப்பட்டுள்ளன.",
      show: "உரிம உரையைக் காட்டு",
      hide: "உரிம உரையை மறை",
    },
    notFoundPage: {
      heading: "பக்கம் கிடைக்கவில்லை",
      back: "முகப்புக்குத் திரும்பு",
    },
  },
};
