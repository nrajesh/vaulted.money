import type { AreaTranslations } from "./types";

/**
 * Sums and decimals in amount boxes, and schedules entered late.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const amountEntry: AreaTranslations = {
  en: {
    amountEntry: {
      title: "Typing amounts",
      fill: "Fill in the decimals for me",
      decimals: "Decimals",
      decimalsHelp:
        "Automatic follows the currency: 2 for euro, 0 for yen, 3 for Kuwaiti dinar. A currency never gets fewer than it needs.",
      automatic: "Automatic",
      exampleType: "Type {{text}}",
      examplePaste: "Paste {{text}}",
      calculator: "Calculator",
      plus: "Plus",
      minus: "Minus",
      times: "Times",
      divide: "Divided by",
      equals: "Equals",
      divideByZero: "Cannot divide by 0",
    },
    scheduled: {
      late: {
        about: "Each payment is added to your transactions on its day.",
        tooOld: "Choose a date within the last year",
        ended: "Nothing is left to schedule before this date",
        titleOne: "Also record the payment of {{date}}?",
        titleMany: "Also record the {{total}} missed payments?",
        range: "From {{first}} to {{last}}.",
        next: "The schedule carries on from {{date}}.",
        scheduleOnly: "Only schedule",
        record: "Record and schedule",
      },
    },
  },
  es: {
    amountEntry: {
      title: "Escribir importes",
      fill: "Completar los decimales por mí",
      decimals: "Decimales",
      decimalsHelp:
        "Automático sigue la moneda: 2 para el euro, 0 para el yen, 3 para el dinar kuwaití. Una moneda nunca recibe menos de los que necesita.",
      automatic: "Automático",
      exampleType: "Escribe {{text}}",
      examplePaste: "Pega {{text}}",
      calculator: "Calculadora",
      plus: "Más",
      minus: "Menos",
      times: "Por",
      divide: "Dividido entre",
      equals: "Igual",
      divideByZero: "No se puede dividir entre 0",
    },
    scheduled: {
      late: {
        about: "Cada pago se añade a tus transacciones el día que toca.",
        tooOld: "Elige una fecha del último año",
        ended: "No queda nada que programar antes de esta fecha",
        titleOne: "¿Registrar también el pago del {{date}}?",
        titleMany: "¿Registrar también los {{total}} pagos pendientes?",
        range: "Del {{first}} al {{last}}.",
        next: "La programación continúa a partir del {{date}}.",
        scheduleOnly: "Solo programar",
        record: "Registrar y programar",
      },
    },
  },
  zh: {
    amountEntry: {
      title: "输入金额",
      fill: "自动填入小数位",
      decimals: "小数位数",
      decimalsHelp:
        "“自动”按货币决定：欧元 2 位，日元 0 位，科威特第纳尔 3 位。任何货币都不会少于其所需的位数。",
      automatic: "自动",
      exampleType: "输入 {{text}}",
      examplePaste: "粘贴 {{text}}",
      calculator: "计算器",
      plus: "加",
      minus: "减",
      times: "乘",
      divide: "除以",
      equals: "等于",
      divideByZero: "不能除以 0",
    },
    scheduled: {
      late: {
        about: "每笔付款会在当天添加到您的交易中。",
        tooOld: "请选择最近一年内的日期",
        ended: "此日期之前已没有可计划的付款",
        titleOne: "同时记录 {{date}} 的付款吗？",
        titleMany: "同时记录错过的 {{total}} 笔付款吗？",
        range: "从 {{first}} 到 {{last}}。",
        next: "计划将从 {{date}} 继续。",
        scheduleOnly: "仅计划",
        record: "记录并计划",
      },
    },
  },
  nl: {
    amountEntry: {
      title: "Bedragen typen",
      fill: "Decimalen voor mij invullen",
      decimals: "Decimalen",
      decimalsHelp:
        "Automatisch volgt de valuta: 2 voor de euro, 0 voor de yen, 3 voor de Koeweitse dinar. Een valuta krijgt er nooit minder dan nodig.",
      automatic: "Automatisch",
      exampleType: "Typ {{text}}",
      examplePaste: "Plak {{text}}",
      calculator: "Rekenmachine",
      plus: "Plus",
      minus: "Min",
      times: "Keer",
      divide: "Gedeeld door",
      equals: "Is gelijk aan",
      divideByZero: "Delen door 0 kan niet",
    },
    scheduled: {
      late: {
        about: "Elke betaling komt op de dag zelf bij je transacties.",
        tooOld: "Kies een datum in het afgelopen jaar",
        ended: "Er is niets meer te plannen vóór deze datum",
        titleOne: "Ook de betaling van {{date}} vastleggen?",
        titleMany: "Ook de {{total}} gemiste betalingen vastleggen?",
        range: "Van {{first}} tot en met {{last}}.",
        next: "De planning gaat verder vanaf {{date}}.",
        scheduleOnly: "Alleen plannen",
        record: "Vastleggen en plannen",
      },
    },
  },
  ta: {
    amountEntry: {
      title: "தொகைகளை உள்ளிடுதல்",
      fill: "தசமங்களை எனக்காக நிரப்பு",
      decimals: "தசம இடங்கள்",
      decimalsHelp:
        "தானியங்கி நாணயத்தைப் பின்பற்றும்: யூரோவுக்கு 2, யென்னுக்கு 0, குவைத் தினாருக்கு 3. எந்த நாணயமும் தனக்குத் தேவையானதை விடக் குறைவாகப் பெறாது.",
      automatic: "தானியங்கி",
      exampleType: "{{text}} என உள்ளிட்டால்",
      examplePaste: "{{text}} என ஒட்டினால்",
      calculator: "கணிப்பான்",
      plus: "கூட்டல்",
      minus: "கழித்தல்",
      times: "பெருக்கல்",
      divide: "வகுத்தல்",
      equals: "சமம்",
      divideByZero: "0 ஆல் வகுக்க முடியாது",
    },
    scheduled: {
      late: {
        about: "ஒவ்வொரு கட்டணமும் அதற்குரிய நாளில் உங்கள் பரிவர்த்தனைகளில் சேர்க்கப்படும்.",
        tooOld: "கடந்த ஓராண்டுக்குள் உள்ள தேதியைத் தேர்வுசெய்யவும்",
        ended: "இந்தத் தேதிக்கு முன் திட்டமிட எதுவும் இல்லை",
        titleOne: "{{date}} தேதியின் கட்டணத்தையும் பதிவு செய்யவா?",
        titleMany: "தவறிய {{total}} கட்டணங்களையும் பதிவு செய்யவா?",
        range: "{{first}} முதல் {{last}} வரை.",
        next: "திட்டம் {{date}} முதல் தொடரும்.",
        scheduleOnly: "திட்டமிட மட்டும்",
        record: "பதிவு செய்து திட்டமிடு",
      },
    },
  },
};
