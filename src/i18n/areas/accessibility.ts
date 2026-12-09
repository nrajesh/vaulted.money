import type { AreaTranslations } from "./types";

/**
 * Names and descriptions for keyboard and screen reader users: the skip link,
 * browser tab titles, calendar days and their legend, filter chips and chart
 * summaries. Machine-written: ask a native speaker to review.
 */
export const accessibility: AreaTranslations = {
  en: {
    a11y: {
      skipToContent: "Skip to main content",
      pageTitle: {
        notFound: "Page not found",
        ledgers: "Ledgers",
        privacy: "Privacy policy",
        acknowledgments: "Acknowledgments",
        sectionPage: "{{section}}: {{page}}",
      },
      calendar: {
        dayNone: "{{date}}: no transactions",
        dayCount_one: "{{date}}: {{count}} transaction, net {{amount}}",
        dayCount_other: "{{date}}: {{count}} transactions, net {{amount}}",
        dayScheduled: "{{label}}. Has a scheduled transaction.",
        legendTitle: "How to read the days",
        legendIncome: "Green: more came in than went out",
        legendSpending: "Red: more went out than came in",
        legendScheduled: "Blue dot: a scheduled transaction is due",
        legendCount: "Number: transactions that day, scheduled ones included",
      },
      filters: {
        remove: "Remove filter: {{label}}",
      },
      charts: {
        stackedCategories:
          "Bar chart of spending by category, split by sub-category. Top: {{top}}.",
        stackedCategoriesEmpty:
          "Bar chart of spending by category. There is no spending to show.",
        trendForecast:
          "Area chart of net income by month, with a 6-month forecast.",
        trends:
          "Area chart of monthly spending and income, with the budget target.",
        sankey:
          "Flow chart of money from income sources through accounts to expense categories.",
        col: {
          name: "Name",
          amount: "Amount",
          month: "Month",
          actual: "Actual",
          forecast: "Forecast",
          income: "Income",
          expenses: "Expenses",
          budget: "Budget target",
          from: "From",
          to: "To",
        },
        legendTitle: "Sub-categories",
      },
    },
  },
  es: {
    a11y: {
      skipToContent: "Saltar al contenido principal",
      pageTitle: {
        notFound: "Página no encontrada",
        ledgers: "Libros",
        privacy: "Política de privacidad",
        acknowledgments: "Agradecimientos",
        sectionPage: "{{section}}: {{page}}",
      },
      calendar: {
        dayNone: "{{date}}: sin transacciones",
        dayCount_one: "{{date}}: {{count}} transacción, neto {{amount}}",
        dayCount_other: "{{date}}: {{count}} transacciones, neto {{amount}}",
        dayScheduled: "{{label}}. Tiene una transacción programada.",
        legendTitle: "Cómo leer los días",
        legendIncome: "Verde: entró más de lo que salió",
        legendSpending: "Rojo: salió más de lo que entró",
        legendScheduled: "Punto azul: hay una transacción programada",
        legendCount:
          "Número: transacciones de ese día, incluidas las programadas",
      },
      filters: {
        remove: "Quitar filtro: {{label}}",
      },
      charts: {
        stackedCategories:
          "Gráfico de barras del gasto por categoría, dividido por subcategoría. Mayor: {{top}}.",
        stackedCategoriesEmpty:
          "Gráfico de barras del gasto por categoría. No hay gastos que mostrar.",
        trendForecast:
          "Gráfico de áreas del ingreso neto por mes, con una previsión de 6 meses.",
        trends:
          "Gráfico de áreas del gasto e ingreso mensual, con el objetivo del presupuesto.",
        sankey:
          "Diagrama de flujo del dinero desde los ingresos, pasando por las cuentas, hasta las categorías de gasto.",
        col: {
          name: "Nombre",
          amount: "Importe",
          month: "Mes",
          actual: "Real",
          forecast: "Previsión",
          income: "Ingresos",
          expenses: "Gastos",
          budget: "Objetivo del presupuesto",
          from: "Desde",
          to: "Hasta",
        },
        legendTitle: "Subcategorías",
      },
    },
  },
  zh: {
    a11y: {
      skipToContent: "跳到主要内容",
      pageTitle: {
        notFound: "找不到页面",
        ledgers: "账本",
        privacy: "隐私政策",
        acknowledgments: "致谢",
        sectionPage: "{{section}}：{{page}}",
      },
      calendar: {
        dayNone: "{{date}}：没有交易",
        dayCount_other: "{{date}}：{{count}} 笔交易，净额 {{amount}}",
        dayScheduled: "{{label}}。有一笔计划交易。",
        legendTitle: "如何阅读日期",
        legendIncome: "绿色：收入多于支出",
        legendSpending: "红色：支出多于收入",
        legendScheduled: "蓝点：有计划交易到期",
        legendCount: "数字：当天的交易笔数，包含计划中的交易",
      },
      filters: {
        remove: "移除筛选：{{label}}",
      },
      charts: {
        stackedCategories: "按类别的支出柱状图，按子类别拆分。最高：{{top}}。",
        stackedCategoriesEmpty: "按类别的支出柱状图。没有可显示的支出。",
        trendForecast: "按月净收入面积图，含 6 个月预测。",
        trends: "每月支出与收入面积图，含预算目标。",
        sankey: "资金从收入来源经账户流向支出类别的流向图。",
        col: {
          name: "名称",
          amount: "金额",
          month: "月份",
          actual: "实际",
          forecast: "预测",
          income: "收入",
          expenses: "支出",
          budget: "预算目标",
          from: "来源",
          to: "去向",
        },
        legendTitle: "子类别",
      },
    },
  },
  nl: {
    a11y: {
      skipToContent: "Ga naar de hoofdinhoud",
      pageTitle: {
        notFound: "Pagina niet gevonden",
        ledgers: "Grootboeken",
        privacy: "Privacybeleid",
        acknowledgments: "Dankwoord",
        sectionPage: "{{section}}: {{page}}",
      },
      calendar: {
        dayNone: "{{date}}: geen transacties",
        dayCount_one: "{{date}}: {{count}} transactie, netto {{amount}}",
        dayCount_other: "{{date}}: {{count}} transacties, netto {{amount}}",
        dayScheduled: "{{label}}. Heeft een geplande transactie.",
        legendTitle: "Zo lees je de dagen",
        legendIncome: "Groen: er kwam meer binnen dan er uitging",
        legendSpending: "Rood: er ging meer uit dan er binnenkwam",
        legendScheduled: "Blauwe stip: er staat een geplande transactie",
        legendCount: "Getal: transacties die dag, inclusief geplande",
      },
      filters: {
        remove: "Filter verwijderen: {{label}}",
      },
      charts: {
        stackedCategories:
          "Staafdiagram van uitgaven per categorie, verdeeld per subcategorie. Hoogste: {{top}}.",
        stackedCategoriesEmpty:
          "Staafdiagram van uitgaven per categorie. Er zijn geen uitgaven om te tonen.",
        trendForecast:
          "Vlakdiagram van netto inkomen per maand, met een voorspelling van 6 maanden.",
        trends:
          "Vlakdiagram van maandelijkse uitgaven en inkomsten, met het budgetdoel.",
        sankey:
          "Stroomdiagram van geld van inkomstenbronnen via rekeningen naar uitgavencategorieën.",
        col: {
          name: "Naam",
          amount: "Bedrag",
          month: "Maand",
          actual: "Werkelijk",
          forecast: "Voorspelling",
          income: "Inkomsten",
          expenses: "Uitgaven",
          budget: "Budgetdoel",
          from: "Van",
          to: "Naar",
        },
        legendTitle: "Subcategorieën",
      },
    },
  },
  ta: {
    a11y: {
      skipToContent: "முதன்மை உள்ளடக்கத்திற்குச் செல்",
      pageTitle: {
        notFound: "பக்கம் கிடைக்கவில்லை",
        ledgers: "லெட்ஜர்கள்",
        privacy: "தனியுரிமைக் கொள்கை",
        acknowledgments: "நன்றிகள்",
        sectionPage: "{{section}}: {{page}}",
      },
      calendar: {
        dayNone: "{{date}}: பரிவர்த்தனைகள் இல்லை",
        dayCount_one: "{{date}}: {{count}} பரிவர்த்தனை, நிகரம் {{amount}}",
        dayCount_other: "{{date}}: {{count}} பரிவர்த்தனைகள், நிகரம் {{amount}}",
        dayScheduled: "{{label}}. திட்டமிட்ட பரிவர்த்தனை உள்ளது.",
        legendTitle: "நாட்களை எப்படிப் படிப்பது",
        legendIncome: "பச்சை: செலவை விட வரவு அதிகம்",
        legendSpending: "சிவப்பு: வரவை விட செலவு அதிகம்",
        legendScheduled: "நீலப் புள்ளி: திட்டமிட்ட பரிவர்த்தனை உள்ளது",
        legendCount: "எண்: அந்த நாளின் பரிவர்த்தனைகள், திட்டமிடப்பட்டவை உட்பட",
      },
      filters: {
        remove: "வடிகட்டியை நீக்கு: {{label}}",
      },
      charts: {
        stackedCategories:
          "வகை வாரியான செலவு பட்டை வரைபடம், துணை வகையாகப் பிரிக்கப்பட்டது. உயர்ந்தது: {{top}}.",
        stackedCategoriesEmpty:
          "வகை வாரியான செலவு பட்டை வரைபடம். காட்ட செலவு இல்லை.",
        trendForecast:
          "மாதவாரி நிகர வருமானத்தின் பரப்பு வரைபடம், 6 மாத முன்கணிப்புடன்.",
        trends: "மாதாந்திர செலவு மற்றும் வருமானத்தின் பரப்பு வரைபடம், பட்ஜெட் இலக்குடன்.",
        sankey:
          "வருமான மூலங்களிலிருந்து கணக்குகள் வழியாக செலவு வகைகளுக்குச் செல்லும் பணப் பாய்வு வரைபடம்.",
        col: {
          name: "பெயர்",
          amount: "தொகை",
          month: "மாதம்",
          actual: "உண்மை",
          forecast: "முன்கணிப்பு",
          income: "வருமானம்",
          expenses: "செலவுகள்",
          budget: "பட்ஜெட் இலக்கு",
          from: "இருந்து",
          to: "க்கு",
        },
        legendTitle: "துணை வகைகள்",
      },
    },
  },
};
