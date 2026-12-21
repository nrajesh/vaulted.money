import type { AreaTranslations } from "./types";

/**
 * The "Transfer between my accounts" switch, shown when the payee has the same
 * name as one of the accounts.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const transferChoice: AreaTranslations = {
  en: {
    transferChoice: {
      label: "Transfer between my accounts",
      on: "Posted to both accounts as a transfer.",
      off: "Saved as a normal payment to the payee, with its own category.",
    },
  },
  es: {
    transferChoice: {
      label: "Transferencia entre mis cuentas",
      on: "Se registra en ambas cuentas como transferencia.",
      off: "Se guarda como un pago normal al beneficiario, con su propia categoría.",
    },
  },
  zh: {
    transferChoice: {
      label: "我的账户之间的转账",
      on: "作为转账记入两个账户。",
      off: "作为向收款方的普通付款保存，使用自己的类别。",
    },
  },
  nl: {
    transferChoice: {
      label: "Overboeking tussen mijn rekeningen",
      on: "Als overboeking op beide rekeningen geboekt.",
      off: "Opgeslagen als gewone betaling aan de begunstigde, met een eigen categorie.",
    },
  },
  ta: {
    transferChoice: {
      label: "எனது கணக்குகளுக்கு இடையிலான பரிமாற்றம்",
      on: "பரிமாற்றமாக இரு கணக்குகளிலும் பதிவு செய்யப்படும்.",
      off: "பெறுநருக்கான சாதாரண கட்டணமாக, அதன் சொந்த வகையுடன் சேமிக்கப்படும்.",
    },
  },
};
