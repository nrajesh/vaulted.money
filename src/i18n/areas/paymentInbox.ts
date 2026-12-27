import type { AreaTranslations } from "./types";

/** Card payments noted by the phone's shortcuts, waiting to be checked. */
const words = (
  title: string,
  review: string,
  discard: string,
  discardTitle: string,
  discardHint: string,
) => ({
  paymentInbox: { title, review, discard, discardTitle, discardHint },
});

export const paymentInboxWords: AreaTranslations = {
  en: words(
    "Card payments to check: {{count}}",
    "Review",
    "Discard",
    "Discard this payment?",
    "It will not be added to your transactions.",
  ),
  es: words(
    "Pagos con tarjeta por revisar: {{count}}",
    "Revisar",
    "Descartar",
    "¿Descartar este pago?",
    "No se añadirá a tus transacciones.",
  ),
  zh: words(
    "待核对的刷卡付款：{{count}}",
    "核对",
    "丢弃",
    "丢弃这笔付款？",
    "它不会添加到你的交易中。",
  ),
  nl: words(
    "Kaartbetalingen om te controleren: {{count}}",
    "Controleren",
    "Verwijderen",
    "Deze betaling verwijderen?",
    "Ze wordt niet aan je transacties toegevoegd.",
  ),
  ta: words(
    "சரிபார்க்க வேண்டிய அட்டைக் கட்டணங்கள்: {{count}}",
    "சரிபார்",
    "நிராகரி",
    "இந்தக் கட்டணத்தை நிராகரிக்கவா?",
    "இது உங்கள் பரிவர்த்தனைகளில் சேர்க்கப்படாது.",
  ),
};
