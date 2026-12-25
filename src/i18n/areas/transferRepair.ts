import type { AreaTranslations } from "./types";

/** Checking and correcting older transfers. Machine-written: ask a native speaker to review. */
export const transferRepair: AreaTranslations = {
  en: {
    transactions: {
      header: { checkTransfers: "Check older transfers" },
      repair: {
        title: "Check older transfers",
        description:
          "These transfers look wrong. Nothing changes until you correct one.",
        none: "All your transfers look right.",
        direction: "Money moves from {{from}} to {{to}}.",
        received: "Amount that arrived in {{account}}",
        swap: "Swap direction",
        fix: "Correct this one",
      },
    },
    pageActions: {
      descriptions: {
        checkTransfers: "Correct transfers that were saved wrongly",
      },
    },
  },
  es: {
    transactions: {
      header: { checkTransfers: "Revisar transferencias antiguas" },
      repair: {
        title: "Revisar transferencias antiguas",
        description:
          "Estas transferencias parecen incorrectas. Nada cambia hasta que corrijas una.",
        none: "Todas tus transferencias están bien.",
        direction: "El dinero pasa de {{from}} a {{to}}.",
        received: "Importe que llegó a {{account}}",
        swap: "Cambiar el sentido",
        fix: "Corregir esta",
      },
    },
    pageActions: {
      descriptions: {
        checkTransfers: "Corrige transferencias guardadas con errores",
      },
    },
  },
  zh: {
    transactions: {
      header: { checkTransfers: "检查旧的转账" },
      repair: {
        title: "检查旧的转账",
        description: "这些转账看起来有误。在您更正之前不会有任何改动。",
        none: "您的所有转账都正确。",
        direction: "资金从 {{from}} 转到 {{to}}。",
        received: "{{account}} 到账金额",
        swap: "交换方向",
        fix: "更正此项",
      },
    },
    pageActions: { descriptions: { checkTransfers: "更正保存错误的转账" } },
  },
  nl: {
    transactions: {
      header: { checkTransfers: "Oudere overschrijvingen controleren" },
      repair: {
        title: "Oudere overschrijvingen controleren",
        description:
          "Deze overschrijvingen lijken fout. Er verandert niets tot je er een herstelt.",
        none: "Al je overschrijvingen kloppen.",
        direction: "Geld gaat van {{from}} naar {{to}}.",
        received: "Bedrag dat op {{account}} is aangekomen",
        swap: "Richting omdraaien",
        fix: "Deze herstellen",
      },
    },
    pageActions: {
      descriptions: {
        checkTransfers: "Verkeerd opgeslagen overschrijvingen herstellen",
      },
    },
  },
  ta: {
    transactions: {
      header: { checkTransfers: "பழைய பரிமாற்றங்களைச் சரிபார்" },
      repair: {
        title: "பழைய பரிமாற்றங்களைச் சரிபார்",
        description:
          "இந்தப் பரிமாற்றங்கள் தவறாகத் தெரிகின்றன. நீங்கள் திருத்தும் வரை எதுவும் மாறாது.",
        none: "உங்கள் எல்லாப் பரிமாற்றங்களும் சரியாக உள்ளன.",
        direction: "பணம் {{from}} இலிருந்து {{to}} க்குச் செல்கிறது.",
        received: "{{account}} இல் வந்த தொகை",
        swap: "திசையை மாற்று",
        fix: "இதைத் திருத்து",
      },
    },
    pageActions: {
      descriptions: { checkTransfers: "தவறாகச் சேமித்த பரிமாற்றங்களைத் திருத்து" },
    },
  },
};
