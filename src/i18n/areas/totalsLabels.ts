import type { AreaTranslations } from "./types";

/**
 * Labels that say which dates a total covers and what it leaves out (UI audit
 * batch 13), plus the plain names for the Financial Runway card and the Add
 * transaction amount fields. Machine-written for es, zh, nl and ta: ask a
 * native speaker to review.
 */
export const totalsLabels: AreaTranslations = {
  en: {
    totals: {
      allDates: "All dates",
      periodNote:
        "{{period}} · Transfers between your own accounts are not counted.",
      transfersNotCounted:
        "Transfers between your own accounts are not counted.",
      includesUpcoming:
        "Includes {{amount}} of scheduled expenses that have not happened yet.",
    },
    dashboard: {
      budgetStatus: {
        periodNote:
          "Each budget over its own period (month, quarter or year). Transfers are not counted.",
      },
      runway: { titleSaving: "Saved per month", netWorth: "Net worth" },
    },
    dialogs: {
      addEditTransaction: {
        fields: {
          amountSent: "Amount sent",
          amountReceived: "Amount received",
        },
      },
    },
  },
  es: {
    totals: {
      allDates: "Todas las fechas",
      periodNote:
        "{{period}} · Las transferencias entre tus propias cuentas no se cuentan.",
      transfersNotCounted:
        "Las transferencias entre tus propias cuentas no se cuentan.",
      includesUpcoming:
        "Incluye {{amount}} de gastos programados que aún no han ocurrido.",
    },
    dashboard: {
      budgetStatus: {
        periodNote:
          "Cada presupuesto en su propio periodo (mes, trimestre o año). Las transferencias no se cuentan.",
      },
      runway: { titleSaving: "Ahorro al mes", netWorth: "Patrimonio neto" },
    },
    dialogs: {
      addEditTransaction: {
        fields: {
          amountSent: "Importe enviado",
          amountReceived: "Importe recibido",
        },
      },
    },
  },
  zh: {
    totals: {
      allDates: "所有日期",
      periodNote: "{{period}} · 您自己账户之间的转账不计入。",
      transfersNotCounted: "您自己账户之间的转账不计入。",
      includesUpcoming: "包含 {{amount}} 尚未发生的计划支出。",
    },
    dashboard: {
      budgetStatus: {
        periodNote: "每个预算按各自的周期（月、季度或年）计算。转账不计入。",
      },
      runway: { titleSaving: "每月节省", netWorth: "净资产" },
    },
    dialogs: {
      addEditTransaction: {
        fields: { amountSent: "转出金额", amountReceived: "转入金额" },
      },
    },
  },
  nl: {
    totals: {
      allDates: "Alle datums",
      periodNote:
        "{{period}} · Overboekingen tussen je eigen rekeningen tellen niet mee.",
      transfersNotCounted:
        "Overboekingen tussen je eigen rekeningen tellen niet mee.",
      includesUpcoming:
        "Inclusief {{amount}} aan geplande uitgaven die nog niet hebben plaatsgevonden.",
    },
    dashboard: {
      budgetStatus: {
        periodNote:
          "Elk budget over zijn eigen periode (maand, kwartaal of jaar). Overboekingen tellen niet mee.",
      },
      runway: { titleSaving: "Gespaard per maand", netWorth: "Nettovermogen" },
    },
    dialogs: {
      addEditTransaction: {
        fields: {
          amountSent: "Verzonden bedrag",
          amountReceived: "Ontvangen bedrag",
        },
      },
    },
  },
  ta: {
    totals: {
      allDates: "அனைத்து தேதிகளும்",
      periodNote:
        "{{period}} · உங்கள் சொந்தக் கணக்குகளுக்கு இடையிலான பரிமாற்றங்கள் கணக்கில் சேராது.",
      transfersNotCounted:
        "உங்கள் சொந்தக் கணக்குகளுக்கு இடையிலான பரிமாற்றங்கள் கணக்கில் சேராது.",
      includesUpcoming:
        "இன்னும் நடக்காத திட்டமிட்ட செலவுகளில் {{amount}} சேர்க்கப்பட்டுள்ளது.",
    },
    dashboard: {
      budgetStatus: {
        periodNote:
          "ஒவ்வொரு வரவு செலவுத் திட்டமும் அதன் சொந்தக் காலத்துக்கு (மாதம், காலாண்டு அல்லது ஆண்டு). பரிமாற்றங்கள் கணக்கில் சேராது.",
      },
      runway: { titleSaving: "மாதம் சேமிப்பு", netWorth: "நிகர மதிப்பு" },
    },
    dialogs: {
      addEditTransaction: {
        fields: { amountSent: "அனுப்பிய தொகை", amountReceived: "பெற்ற தொகை" },
      },
    },
  },
};
