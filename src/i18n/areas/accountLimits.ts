import type { AreaTranslations } from "./types";

/**
 * Limits per account, the next payment, closed accounts and daily totals.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const accountLimits: AreaTranslations = {
  en: {
    accountLimits: {
      nextTomorrow: "tomorrow · {{amount}}",
      nextInDays: "in {{count}} days · {{amount}}",
      nothingDue: "Nothing due this week",
      belowZero: "Below zero",
      belowLimit: "Below your limit of {{limit}}",
      dropsTo: "Drops to {{balance}} on {{date}}",
      dropsBelowLimit:
        "Drops to {{balance}} on {{date}}, under your limit of {{limit}}",
      closeToLimit: "Close to your limit of {{limit}}",
      littleLeft: "Only {{balance}} left on {{date}}",
      littleLeftLimit:
        "Down to {{balance}} on {{date}}, close to your limit of {{limit}}",
      tomorrow: "Tomorrow",
      inDays: "In {{count}} days",
      takesTo: "Takes {{account}} to {{balance}}",
      takesBelowLimit:
        "Takes {{account}} to {{balance}}, under its limit of {{limit}}",
      dayToday: "Today, {{date}}",
      dayYesterday: "Yesterday, {{date}}",
      dayTomorrow: "Tomorrow, {{date}}",
      dayTotal: "Total {{amount}}",
      dayOnPreviousPage: "More from this day on the previous page",
      dayOnNextPage: "More from this day on the next page",
      warnBelow: "Warn me below",
      warnBelowHint:
        "Marks the account when a scheduled payment takes it under this amount. Left empty it is 0, or the credit limit of a card.",
      warnBelowEmpty: "Automatic",
      closed: "Closed",
      closedAccount: "Closed account",
      closedHint:
        "Turns grey and leaves every list where you pick an account. Its past transactions stay.",
      closedSchedules_one:
        "{{count}} scheduled payment of this account keeps running until you delete it.",
      closedSchedules_other:
        "{{count}} scheduled payments of this account keep running until you delete them.",
      close: "Close account",
      reopen: "Reopen account",
      alertsScope:
        "Alerts look at your accounts and budgets as they are today, whatever dates you pick. Insights follow your filters.",
      includeClosed: "Include closed accounts",
    },
  },
  es: {
    accountLimits: {
      nextTomorrow: "mañana · {{amount}}",
      nextInDays: "en {{count}} días · {{amount}}",
      nothingDue: "Nada pendiente esta semana",
      belowZero: "Por debajo de cero",
      belowLimit: "Por debajo de tu límite de {{limit}}",
      dropsTo: "Baja a {{balance}} el {{date}}",
      dropsBelowLimit:
        "Baja a {{balance}} el {{date}}, por debajo de tu límite de {{limit}}",
      closeToLimit: "Cerca de tu límite de {{limit}}",
      littleLeft: "Solo quedan {{balance}} el {{date}}",
      littleLeftLimit:
        "Se queda en {{balance}} el {{date}}, cerca de tu límite de {{limit}}",
      tomorrow: "Mañana",
      inDays: "En {{count}} días",
      takesTo: "Deja {{account}} en {{balance}}",
      takesBelowLimit:
        "Deja {{account}} en {{balance}}, por debajo de su límite de {{limit}}",
      dayToday: "Hoy, {{date}}",
      dayYesterday: "Ayer, {{date}}",
      dayTomorrow: "Mañana, {{date}}",
      dayTotal: "Total {{amount}}",
      dayOnPreviousPage: "Más de este día en la página anterior",
      dayOnNextPage: "Más de este día en la página siguiente",
      warnBelow: "Avisarme por debajo de",
      warnBelowHint:
        "Marca la cuenta cuando un pago programado la deja por debajo de este importe. Vacío equivale a 0, o al límite de crédito de una tarjeta.",
      warnBelowEmpty: "Automático",
      closed: "Cerrada",
      closedAccount: "Cuenta cerrada",
      closedHint:
        "Se muestra en gris y sale de todas las listas donde eliges una cuenta. Sus transacciones anteriores se conservan.",
      closedSchedules_one:
        "{{count}} pago programado de esta cuenta sigue activo hasta que lo elimines.",
      closedSchedules_other:
        "{{count}} pagos programados de esta cuenta siguen activos hasta que los elimines.",
      close: "Cerrar cuenta",
      reopen: "Reabrir cuenta",
      alertsScope:
        "Las alertas miran tus cuentas y presupuestos tal como están hoy, sean cuales sean las fechas elegidas. Las conclusiones siguen tus filtros.",
      includeClosed: "Incluir cuentas cerradas",
    },
  },
  zh: {
    accountLimits: {
      nextTomorrow: "明天 · {{amount}}",
      nextInDays: "{{count}} 天后 · {{amount}}",
      nothingDue: "本周没有待付款项",
      belowZero: "低于零",
      belowLimit: "低于您设定的下限 {{limit}}",
      dropsTo: "{{date}} 将降至 {{balance}}",
      dropsBelowLimit:
        "{{date}} 将降至 {{balance}}，低于您设定的下限 {{limit}}",
      closeToLimit: "接近您设定的下限 {{limit}}",
      littleLeft: "{{date}} 仅剩 {{balance}}",
      littleLeftLimit: "{{date}} 将剩 {{balance}}，接近您设定的下限 {{limit}}",
      tomorrow: "明天",
      inDays: "{{count}} 天后",
      takesTo: "{{account}} 将降至 {{balance}}",
      takesBelowLimit: "{{account}} 将降至 {{balance}}，低于其下限 {{limit}}",
      dayToday: "今天，{{date}}",
      dayYesterday: "昨天，{{date}}",
      dayTomorrow: "明天，{{date}}",
      dayTotal: "合计 {{amount}}",
      dayOnPreviousPage: "上一页还有当天的交易",
      dayOnNextPage: "下一页还有当天的交易",
      warnBelow: "低于此金额时提醒我",
      warnBelowHint:
        "当计划付款使余额低于此金额时标记该账户。留空则为 0，信用卡则为其信用额度。",
      warnBelowEmpty: "自动",
      closed: "已关闭",
      closedAccount: "已关闭的账户",
      closedHint:
        "显示为灰色，并从所有选择账户的列表中移除。以往的交易会保留。",
      closedSchedules_one:
        "此账户的 {{count}} 笔计划付款会继续执行，直到您将其删除。",
      closedSchedules_other:
        "此账户的 {{count}} 笔计划付款会继续执行，直到您将其删除。",
      close: "关闭账户",
      reopen: "重新启用账户",
      alertsScope:
        "提醒按今天的账户和预算计算，与所选日期无关。洞察则跟随你的筛选。",
      includeClosed: "包含已关闭的账户",
    },
  },
  nl: {
    accountLimits: {
      nextTomorrow: "morgen · {{amount}}",
      nextInDays: "over {{count}} dagen · {{amount}}",
      nothingDue: "Deze week niets te betalen",
      belowZero: "Onder nul",
      belowLimit: "Onder je grens van {{limit}}",
      dropsTo: "Zakt naar {{balance}} op {{date}}",
      dropsBelowLimit:
        "Zakt naar {{balance}} op {{date}}, onder je grens van {{limit}}",
      closeToLimit: "Dicht bij je grens van {{limit}}",
      littleLeft: "Nog maar {{balance}} over op {{date}}",
      littleLeftLimit:
        "Zakt naar {{balance}} op {{date}}, dicht bij je grens van {{limit}}",
      tomorrow: "Morgen",
      inDays: "Over {{count}} dagen",
      takesTo: "Brengt {{account}} op {{balance}}",
      takesBelowLimit:
        "Brengt {{account}} op {{balance}}, onder de grens van {{limit}}",
      dayToday: "Vandaag, {{date}}",
      dayYesterday: "Gisteren, {{date}}",
      dayTomorrow: "Morgen, {{date}}",
      dayTotal: "Totaal {{amount}}",
      dayOnPreviousPage: "Meer van deze dag op de vorige pagina",
      dayOnNextPage: "Meer van deze dag op de volgende pagina",
      warnBelow: "Waarschuw me onder",
      warnBelowHint:
        "Markeert de rekening als een geplande betaling het saldo onder dit bedrag brengt. Leeg is 0, of de kredietlimiet van een kaart.",
      warnBelowEmpty: "Automatisch",
      closed: "Gesloten",
      closedAccount: "Gesloten rekening",
      closedHint:
        "Wordt grijs en verdwijnt uit elke lijst waarin je een rekening kiest. De eerdere transacties blijven.",
      closedSchedules_one:
        "{{count}} geplande betaling van deze rekening loopt door tot je die verwijdert.",
      closedSchedules_other:
        "{{count}} geplande betalingen van deze rekening lopen door tot je ze verwijdert.",
      close: "Rekening sluiten",
      reopen: "Rekening heropenen",
      alertsScope:
        "Waarschuwingen kijken naar je rekeningen en budgetten zoals ze vandaag zijn, welke datums je ook kiest. Inzichten volgen je filters.",
      includeClosed: "Gesloten rekeningen meetellen",
    },
  },
  ta: {
    accountLimits: {
      nextTomorrow: "நாளை · {{amount}}",
      nextInDays: "{{count}} நாட்களில் · {{amount}}",
      nothingDue: "இந்த வாரம் எதுவும் செலுத்த வேண்டியதில்லை",
      belowZero: "பூஜ்ஜியத்திற்குக் கீழே",
      belowLimit: "உங்கள் வரம்பான {{limit}}-க்குக் கீழே",
      dropsTo: "{{date}} அன்று {{balance}} ஆகக் குறையும்",
      dropsBelowLimit:
        "{{date}} அன்று {{balance}} ஆகக் குறையும், உங்கள் வரம்பான {{limit}}-க்குக் கீழே",
      closeToLimit: "உங்கள் வரம்பான {{limit}}-க்கு அருகில்",
      littleLeft: "{{date}} அன்று {{balance}} மட்டுமே மீதம்",
      littleLeftLimit:
        "{{date}} அன்று {{balance}} மீதம், உங்கள் வரம்பான {{limit}}-க்கு அருகில்",
      tomorrow: "நாளை",
      inDays: "{{count}} நாட்களில்",
      takesTo: "{{account}} {{balance}} ஆகக் குறையும்",
      takesBelowLimit:
        "{{account}} {{balance}} ஆகக் குறையும், அதன் வரம்பான {{limit}}-க்குக் கீழே",
      dayToday: "இன்று, {{date}}",
      dayYesterday: "நேற்று, {{date}}",
      dayTomorrow: "நாளை, {{date}}",
      dayTotal: "மொத்தம் {{amount}}",
      dayOnPreviousPage: "இந்த நாளின் மேலும் பதிவுகள் முந்தைய பக்கத்தில்",
      dayOnNextPage: "இந்த நாளின் மேலும் பதிவுகள் அடுத்த பக்கத்தில்",
      warnBelow: "இதற்குக் கீழே சென்றால் எச்சரி",
      warnBelowHint:
        "திட்டமிட்ட கட்டணம் இருப்பை இந்தத் தொகைக்குக் கீழே கொண்டு சென்றால் கணக்கைக் குறிக்கும். காலியாக விட்டால் 0, அல்லது அட்டையின் கடன் வரம்பு.",
      warnBelowEmpty: "தானியங்கி",
      closed: "மூடப்பட்டது",
      closedAccount: "மூடப்பட்ட கணக்கு",
      closedHint:
        "சாம்பல் நிறமாகும்; கணக்கைத் தேர்ந்தெடுக்கும் எல்லாப் பட்டியல்களிலிருந்தும் நீங்கும். முந்தைய பரிவர்த்தனைகள் இருக்கும்.",
      closedSchedules_one:
        "இந்தக் கணக்கின் {{count}} திட்டமிட்ட கட்டணம் நீங்கள் நீக்கும் வரை தொடரும்.",
      closedSchedules_other:
        "இந்தக் கணக்கின் {{count}} திட்டமிட்ட கட்டணங்கள் நீங்கள் நீக்கும் வரை தொடரும்.",
      close: "கணக்கை மூடு",
      reopen: "கணக்கை மீண்டும் திற",
      alertsScope:
        "நீங்கள் எந்தத் தேதியைத் தேர்ந்தாலும், எச்சரிக்கைகள் இன்றைய கணக்குகளையும் பட்ஜெட்டுகளையும் பார்க்கின்றன. நுண்ணறிவுகள் உங்கள் வடிகட்டிகளைப் பின்பற்றுகின்றன.",
      includeClosed: "மூடப்பட்ட கணக்குகளையும் சேர்",
    },
  },
};
