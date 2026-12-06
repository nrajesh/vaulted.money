import type { AreaTranslations } from "./types";

/**
 * Charts screen: the "Other" slice that holds the small categories or payees,
 * and the Simple Reports trend chart's titles and its one-month and empty
 * messages. Machine-written for es, zh, nl and ta: ask a native speaker to
 * review.
 */
export const chartsReadable: AreaTranslations = {
  en: {
    analytics: { chart: { other: "Other" } },
    reports: {
      trends: {
        title: "Trends and analytics",
        description: "Monthly patterns in your spending and income.",
        empty:
          "No income or spending in this period. Widen the date range to see the trend.",
        oneMonth:
          "Only one month falls in this period, so there is no trend to draw yet. Widen the date range to see how it changes.",
      },
    },
  },
  es: {
    analytics: { chart: { other: "Otros" } },
    reports: {
      trends: {
        title: "Tendencias y análisis",
        description: "Patrones mensuales de tus gastos e ingresos.",
        empty:
          "No hay ingresos ni gastos en este periodo. Amplía el rango de fechas para ver la tendencia.",
        oneMonth:
          "Solo un mes entra en este periodo, así que aún no hay tendencia que dibujar. Amplía el rango de fechas para ver cómo cambia.",
      },
    },
  },
  zh: {
    analytics: { chart: { other: "其他" } },
    reports: {
      trends: {
        title: "趋势与分析",
        description: "您每月支出和收入的变化规律。",
        empty: "此期间没有收入或支出。请扩大日期范围以查看趋势。",
        oneMonth:
          "此期间只包含一个月，暂时无法绘制趋势。请扩大日期范围以查看变化。",
      },
    },
  },
  nl: {
    analytics: { chart: { other: "Overig" } },
    reports: {
      trends: {
        title: "Trends en analyse",
        description: "Maandelijkse patronen in je uitgaven en inkomsten.",
        empty:
          "Geen inkomsten of uitgaven in deze periode. Vergroot het datumbereik om de trend te zien.",
        oneMonth:
          "Er valt maar één maand in deze periode, dus er is nog geen trend te tekenen. Vergroot het datumbereik om te zien hoe het verandert.",
      },
    },
  },
  ta: {
    analytics: { chart: { other: "பிற" } },
    reports: {
      trends: {
        title: "போக்குகளும் பகுப்பாய்வும்",
        description: "உங்கள் செலவு மற்றும் வருமானத்தின் மாதாந்திர போக்குகள்.",
        empty:
          "இந்தக் காலத்தில் வருமானமோ செலவோ இல்லை. போக்கைக் காண தேதி வரம்பை விரிவாக்குங்கள்.",
        oneMonth:
          "இந்தக் காலத்தில் ஒரு மாதம் மட்டுமே உள்ளது, எனவே வரைய போக்கு இன்னும் இல்லை. மாற்றத்தைக் காண தேதி வரம்பை விரிவாக்குங்கள்.",
      },
    },
  },
};
