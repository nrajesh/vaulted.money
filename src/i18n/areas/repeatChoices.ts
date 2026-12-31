import type { AreaTranslations } from "./types";

/** The day a schedule repeats on, payments it missed, and arranging accounts. */
const words = (
  repeatOn: Record<
    | "label"
    | "date"
    | "onWeekday"
    | "dayLabel"
    | "first"
    | "second"
    | "third"
    | "fourth"
    | "last"
    | "day"
    | "weekday"
    | "weekend"
    | "shorter"
    | "onWeekend"
    | "keep"
    | "before"
    | "after"
    | "next"
    | "textDate"
    | "textNamed",
    string
  >,
  missed: Record<
    | "title"
    | "about"
    | "due"
    | "add"
    | "addAll"
    | "skip"
    | "skipAll"
    | "skipTitle"
    | "skipHint"
    | "skipAllTitle"
    | "skipAllHint"
    | "showAll"
    | "failed",
    string
  >,
  arrange: Record<"start" | "done" | "hint", string>,
  /** Help cards, each a title and a body. */
  help: Record<"missedPayments" | "repeatDay" | "rearrange", string[]>,
  /** The parts of the User Guide those cards preview. */
  guide: Record<"schedules" | "order", string[]>,
) => ({
  scheduled: { repeatOn, missed },
  accounts: { arrange },
  helpDrawer: {
    cards: Object.fromEntries(
      Object.entries(help).map(([id, [title, body]]) => [id, { title, body }]),
    ),
    guide: Object.fromEntries(
      Object.entries(guide).map(([id, [title, summary]]) => [
        id,
        { title, summary },
      ]),
    ),
  },
});

export const repeatChoicesWords: AreaTranslations = {
  en: words(
    {
      label: "On the",
      onWeekday: "On",
      date: "Date",
      dayLabel: "Which day",
      first: "First",
      second: "Second",
      third: "Third",
      fourth: "Fourth",
      last: "Last",
      day: "Day",
      weekday: "Weekday",
      weekend: "Weekend day",
      shorter: "Shorter months use their last day.",
      onWeekend: "If it's a weekend",
      keep: "Keep the day",
      before: "Friday before",
      after: "Monday after",
      next: "Next: {{dates}}",
      textDate: "{{every}}, on day {{day}}",
      textNamed: "{{every}}, on the {{place}} {{day}}",
    },
    {
      title: "Missed payments: {{count}}",
      about: "These were due while the app was closed. Did they happen?",
      due: "Due {{date}}",
      add: "Add",
      addAll: "Add all",
      skip: "Skip",
      skipAll: "Skip all",
      skipTitle: "Skip this payment?",
      skipHint:
        "It will not be added to your transactions. The next one stays scheduled.",
      skipAllTitle: "Skip all missed payments?",
      skipAllHint:
        "None of them will be added to your transactions. The next ones stay scheduled.",
      showAll: "Show all {{count}}",
      failed: "Nothing was changed. Please try again.",
    },
    {
      start: "Rearrange",
      done: "Done",
      hint: "Drag the dots to move an account.",
    },
    {
      missedPayments: [
        "Payments you missed",
        "If a scheduled payment came due while the app was closed, it waits at the top of Transactions. Add records it on its own day, Skip leaves it out.",
      ],
      repeatDay: [
        "Pick the exact day",
        "Under Repeats, On the sets a day such as the last weekday or the second Tuesday. A payment on the 31st uses the last day of a shorter month.",
      ],
      rearrange: [
        "Change the order",
        "On a phone or tablet, tap Rearrange at the bottom, drag the dots and tap Done. With a mouse, just drag the dots.",
      ],
    },
    {
      schedules: [
        "Scheduled payments",
        "A schedule adds its payment on the day it is due, when the app is open. One that came due while it was closed waits at the top of Transactions for Add or Skip. Monthly and yearly ones can fall on a day such as the last weekday.",
      ],
      order: [
        "Changing the order of accounts",
        "On a touch screen the dots show only after you tap Rearrange, so scrolling never moves an account. Tap Done when you are finished.",
      ],
    },
  ),
  es: words(
    {
      label: "El",
      onWeekday: "El",
      date: "Día",
      dayLabel: "Qué día",
      first: "Primer",
      second: "Segundo",
      third: "Tercer",
      fourth: "Cuarto",
      last: "Último",
      day: "Día",
      weekday: "Día laborable",
      weekend: "Día de fin de semana",
      shorter: "Los meses más cortos usan su último día.",
      onWeekend: "Si cae en fin de semana",
      keep: "Mantener el día",
      before: "Viernes anterior",
      after: "Lunes siguiente",
      next: "Próximas: {{dates}}",
      textDate: "{{every}}, el día {{day}}",
      textNamed: "{{every}}, el {{place}} {{day}}",
    },
    {
      title: "Pagos sin registrar: {{count}}",
      about: "Vencieron con la aplicación cerrada. ¿Se hicieron?",
      due: "Vencía el {{date}}",
      add: "Añadir",
      addAll: "Añadir todos",
      skip: "Omitir",
      skipAll: "Omitir todos",
      skipTitle: "¿Omitir este pago?",
      skipHint:
        "No se añadirá a tus transacciones. El siguiente sigue programado.",
      skipAllTitle: "¿Omitir todos los pagos sin registrar?",
      skipAllHint:
        "Ninguno se añadirá a tus transacciones. Los siguientes siguen programados.",
      showAll: "Mostrar los {{count}}",
      failed: "No se ha cambiado nada. Inténtalo de nuevo.",
    },
    {
      start: "Reordenar",
      done: "Listo",
      hint: "Arrastra los puntos para mover una cuenta.",
    },
    {
      missedPayments: [
        "Pagos que se te pasaron",
        "Si un pago programado venció con la aplicación cerrada, espera arriba en Transacciones. Añadir lo registra en su día; Omitir lo deja fuera.",
      ],
      repeatDay: [
        "Elige el día exacto",
        "En la repetición, El fija un día como el último laborable o el segundo martes. Un pago del día 31 usa el último día de los meses más cortos.",
      ],
      rearrange: [
        "Cambiar el orden",
        "En un móvil o una tableta, toca Reordenar abajo, arrastra los puntos y toca Listo. Con un ratón, arrastra los puntos directamente.",
      ],
    },
    {
      schedules: [
        "Pagos programados",
        "Un pago programado se añade el día que vence, con la aplicación abierta. Si venció mientras estaba cerrada, espera arriba en Transacciones a que elijas Añadir u Omitir. Los mensuales y anuales pueden caer en un día como el último laborable.",
      ],
      order: [
        "Cambiar el orden de las cuentas",
        "En una pantalla táctil los puntos solo aparecen al tocar Reordenar, así que al desplazarte nunca mueves una cuenta. Toca Listo al terminar.",
      ],
    },
  ),
  zh: words(
    {
      label: "日期",
      onWeekday: "星期",
      date: "几号",
      dayLabel: "哪一天",
      first: "第一个",
      second: "第二个",
      third: "第三个",
      fourth: "第四个",
      last: "最后一个",
      day: "自然日",
      weekday: "工作日",
      weekend: "周末日",
      shorter: "天数较少的月份使用当月最后一天。",
      onWeekend: "如遇周末",
      keep: "保持原日期",
      before: "提前到周五",
      after: "推迟到周一",
      next: "接下来：{{dates}}",
      textDate: "{{every}}，{{day}} 日",
      textNamed: "{{every}}，{{place}}{{day}}",
    },
    {
      title: "错过的付款：{{count}}",
      about: "这些付款到期时应用未打开。它们发生了吗？",
      due: "到期日 {{date}}",
      add: "添加",
      addAll: "全部添加",
      skip: "跳过",
      skipAll: "全部跳过",
      skipTitle: "跳过这笔付款？",
      skipHint: "它不会添加到你的交易中。下一笔仍按计划进行。",
      skipAllTitle: "跳过所有错过的付款？",
      skipAllHint: "它们都不会添加到你的交易中。之后的仍按计划进行。",
      showAll: "显示全部 {{count}} 笔",
      failed: "没有任何更改。请重试。",
    },
    {
      start: "调整顺序",
      done: "完成",
      hint: "拖动圆点以移动账户。",
    },
    {
      missedPayments: [
        "错过的付款",
        "如果计划付款到期时应用未打开，它会在“交易”顶部等待。“添加”会记在到期当天，“跳过”则不记录。",
      ],
      repeatDay: [
        "选择确切的日期",
        "在重复设置中，可以用“日期”选择最后一个工作日或第二个星期二等。31 日的付款在较短的月份使用当月最后一天。",
      ],
      rearrange: [
        "调整账户顺序",
        "在手机或平板上，点按底部的“调整顺序”，拖动圆点，然后点按“完成”。使用鼠标时直接拖动圆点即可。",
      ],
    },
    {
      schedules: [
        "计划付款",
        "应用打开时，计划付款会在到期当天自动添加。若到期时应用未打开，它会在“交易”顶部等待你选择“添加”或“跳过”。按月和按年的计划可以设在最后一个工作日等日子。",
      ],
      order: [
        "调整账户顺序",
        "在触摸屏上，点按“调整顺序”后才会显示圆点，因此滚动时不会移动账户。完成后点按“完成”。",
      ],
    },
  ),
  nl: words(
    {
      label: "Op de",
      onWeekday: "Op",
      date: "Datum",
      dayLabel: "Welke dag",
      first: "Eerste",
      second: "Tweede",
      third: "Derde",
      fourth: "Vierde",
      last: "Laatste",
      day: "Dag",
      weekday: "Werkdag",
      weekend: "Weekenddag",
      shorter: "Kortere maanden gebruiken hun laatste dag.",
      onWeekend: "Als het weekend is",
      keep: "Dag behouden",
      before: "Vrijdag ervoor",
      after: "Maandag erna",
      next: "Volgende: {{dates}}",
      textDate: "{{every}}, op dag {{day}}",
      textNamed: "{{every}}, op de {{place}} {{day}}",
    },
    {
      title: "Gemiste betalingen: {{count}}",
      about: "Deze vielen toen de app dicht was. Zijn ze gedaan?",
      due: "Gepland op {{date}}",
      add: "Toevoegen",
      addAll: "Alles toevoegen",
      skip: "Overslaan",
      skipAll: "Alles overslaan",
      skipTitle: "Deze betaling overslaan?",
      skipHint:
        "Ze wordt niet aan je transacties toegevoegd. De volgende blijft gepland.",
      skipAllTitle: "Alle gemiste betalingen overslaan?",
      skipAllHint:
        "Geen ervan wordt aan je transacties toegevoegd. De volgende blijven gepland.",
      showAll: "Toon alle {{count}}",
      failed: "Er is niets gewijzigd. Probeer het opnieuw.",
    },
    {
      start: "Volgorde wijzigen",
      done: "Klaar",
      hint: "Sleep de puntjes om een rekening te verplaatsen.",
    },
    {
      missedPayments: [
        "Gemiste betalingen",
        "Viel een geplande betaling toen de app dicht was, dan wacht ze bovenaan Transacties. Toevoegen boekt haar op haar eigen dag, Overslaan laat haar weg.",
      ],
      repeatDay: [
        "Kies de precieze dag",
        "Bij de herhaling kies je met Op de een dag, zoals de laatste werkdag of de tweede dinsdag. Een betaling op de 31e gebruikt in kortere maanden de laatste dag.",
      ],
      rearrange: [
        "De volgorde wijzigen",
        "Tik op een telefoon of tablet onderaan op Volgorde wijzigen, sleep de puntjes en tik op Klaar. Met een muis sleep je de puntjes meteen.",
      ],
    },
    {
      schedules: [
        "Geplande betalingen",
        "Een geplande betaling wordt toegevoegd op de dag zelf, als de app open is. Viel ze toen de app dicht was, dan wacht ze bovenaan Transacties op Toevoegen of Overslaan. Maandelijkse en jaarlijkse kunnen op een dag vallen zoals de laatste werkdag.",
      ],
      order: [
        "De volgorde van rekeningen wijzigen",
        "Op een aanraakscherm verschijnen de puntjes pas als je op Volgorde wijzigen tikt, dus scrollen verplaatst nooit een rekening. Tik op Klaar als je klaar bent.",
      ],
    },
  ),
  ta: words(
    {
      label: "எந்த நாளில்",
      onWeekday: "எந்தக் கிழமை",
      date: "தேதி",
      dayLabel: "எந்த நாள்",
      first: "முதல்",
      second: "இரண்டாம்",
      third: "மூன்றாம்",
      fourth: "நான்காம்",
      last: "கடைசி",
      day: "நாள்",
      weekday: "வேலை நாள்",
      weekend: "வார இறுதி நாள்",
      shorter: "குறைந்த நாட்கள் உள்ள மாதங்களில் கடைசி நாள் பயன்படும்.",
      onWeekend: "வார இறுதியில் வந்தால்",
      keep: "அதே நாள்",
      before: "முந்தைய வெள்ளி",
      after: "அடுத்த திங்கள்",
      next: "அடுத்தவை: {{dates}}",
      textDate: "{{every}}, {{day}}-ஆம் தேதி",
      textNamed: "{{every}}, {{place}} {{day}}",
    },
    {
      title: "தவறிய கட்டணங்கள்: {{count}}",
      about: "செயலி மூடியிருந்தபோது இவற்றின் நாள் கடந்துவிட்டது. இவை நடந்தனவா?",
      due: "நாள்: {{date}}",
      add: "சேர்",
      addAll: "அனைத்தையும் சேர்",
      skip: "தவிர்",
      skipAll: "அனைத்தையும் தவிர்",
      skipTitle: "இந்தக் கட்டணத்தைத் தவிர்க்கவா?",
      skipHint:
        "இது உங்கள் பரிவர்த்தனைகளில் சேர்க்கப்படாது. அடுத்தது திட்டமிட்டபடி இருக்கும்.",
      skipAllTitle: "தவறிய அனைத்துக் கட்டணங்களையும் தவிர்க்கவா?",
      skipAllHint:
        "இவற்றில் எதுவும் உங்கள் பரிவர்த்தனைகளில் சேர்க்கப்படாது. அடுத்தவை திட்டமிட்டபடி இருக்கும்.",
      showAll: "அனைத்து {{count}} ஐயும் காட்டு",
      failed: "எதுவும் மாற்றப்படவில்லை. மீண்டும் முயற்சிக்கவும்.",
    },
    {
      start: "வரிசை மாற்று",
      done: "முடிந்தது",
      hint: "கணக்கை நகர்த்தப் புள்ளிகளை இழுக்கவும்.",
    },
    {
      missedPayments: [
        "தவறிய கட்டணங்கள்",
        "செயலி மூடியிருந்தபோது ஒரு திட்டமிட்ட கட்டணத்தின் நாள் வந்தால், அது பரிவர்த்தனைகளின் மேலே காத்திருக்கும். சேர் என்பது அதை அதன் நாளில் பதிவு செய்யும்; தவிர் என்பது அதை விட்டுவிடும்.",
      ],
      repeatDay: [
        "சரியான நாளைத் தேர்ந்தெடுக்கவும்",
        "மீண்டும் வருவதில், கடைசி வேலை நாள் அல்லது இரண்டாம் செவ்வாய் போன்ற நாளை அமைக்கலாம். 31-ஆம் தேதி கட்டணம் குறைந்த நாட்கள் உள்ள மாதங்களில் கடைசி நாளைப் பயன்படுத்தும்.",
      ],
      rearrange: [
        "வரிசையை மாற்றவும்",
        "தொலைபேசி அல்லது டேப்லெட்டில் கீழே உள்ள வரிசை மாற்று என்பதைத் தட்டி, புள்ளிகளை இழுத்து, முடிந்தது என்பதைத் தட்டவும். மவுஸ் இருந்தால் புள்ளிகளை நேரடியாக இழுக்கவும்.",
      ],
    },
    {
      schedules: [
        "திட்டமிட்ட கட்டணங்கள்",
        "செயலி திறந்திருக்கும்போது, திட்டமிட்ட கட்டணம் அதன் நாளில் சேர்க்கப்படும். செயலி மூடியிருந்தபோது நாள் வந்திருந்தால், பரிவர்த்தனைகளின் மேலே சேர் அல்லது தவிர் என்ற உங்கள் தேர்வுக்குக் காத்திருக்கும். மாத, ஆண்டுக் கட்டணங்கள் கடைசி வேலை நாள் போன்ற நாளில் வரலாம்.",
      ],
      order: [
        "கணக்குகளின் வரிசையை மாற்றுதல்",
        "தொடுதிரையில் வரிசை மாற்று என்பதைத் தட்டிய பிறகே புள்ளிகள் தோன்றும்; எனவே உருட்டும்போது கணக்கு நகராது. முடித்ததும் முடிந்தது என்பதைத் தட்டவும்.",
      ],
    },
  ),
};
