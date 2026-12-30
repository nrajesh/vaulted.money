import type { AreaTranslations } from "./types";

/** Card payments noted by the phone's shortcuts, waiting to be checked. */
const words = (
  title: string,
  review: string,
  discard: string,
  discardTitle: string,
  discardHint: string,
  [discardAll, discardAllTitle, discardAllHint, income, repeats]: string[],
) => ({
  paymentInbox: {
    title,
    review,
    discard,
    discardTitle,
    discardHint,
    discardAll,
    discardAllTitle,
    discardAllHint,
    income,
    repeats,
  },
});

export const paymentInboxWords: AreaTranslations = {
  en: words(
    "Payments to check: {{count}}",
    "Review",
    "Discard",
    "Discard this payment?",
    "It will not be added to your transactions.",
    [
      "Discard all",
      "Discard all waiting payments?",
      "None of them will be added to your transactions.",
      "Income",
      "Noted {{count}} times, shown once",
    ],
  ),
  es: words(
    "Pagos por revisar: {{count}}",
    "Revisar",
    "Descartar",
    "¿Descartar este pago?",
    "No se añadirá a tus transacciones.",
    [
      "Descartar todo",
      "¿Descartar todos los pagos pendientes?",
      "Ninguno se añadirá a tus transacciones.",
      "Ingreso",
      "Anotado {{count}} veces, se muestra una",
    ],
  ),
  zh: words(
    "待核对的付款：{{count}}",
    "核对",
    "丢弃",
    "丢弃这笔付款？",
    "它不会添加到你的交易中。",
    [
      "全部丢弃",
      "丢弃所有待核对的付款？",
      "它们都不会添加到你的交易中。",
      "收入",
      "记录了 {{count}} 次，只显示一次",
    ],
  ),
  nl: words(
    "Betalingen om te controleren: {{count}}",
    "Controleren",
    "Verwijderen",
    "Deze betaling verwijderen?",
    "Ze wordt niet aan je transacties toegevoegd.",
    [
      "Alles verwijderen",
      "Alle wachtende betalingen verwijderen?",
      "Geen ervan wordt aan je transacties toegevoegd.",
      "Inkomsten",
      "{{count}} keer genoteerd, één keer getoond",
    ],
  ),
  ta: words(
    "சரிபார்க்க வேண்டிய கட்டணங்கள்: {{count}}",
    "சரிபார்",
    "நிராகரி",
    "இந்தக் கட்டணத்தை நிராகரிக்கவா?",
    "இது உங்கள் பரிவர்த்தனைகளில் சேர்க்கப்படாது.",
    [
      "அனைத்தையும் நிராகரி",
      "காத்திருக்கும் அனைத்துக் கட்டணங்களையும் நிராகரிக்கவா?",
      "எதுவும் உங்கள் பரிவர்த்தனைகளில் சேர்க்கப்படாது.",
      "வருமானம்",
      "{{count}} முறை பதிவானது, ஒரு முறை காட்டப்படுகிறது",
    ],
  ),
};
