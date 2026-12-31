import type { AreaTranslations } from "./types";

/** The day a schedule repeats on, payments it missed, and arranging accounts. */
const words = (
  repeatOn: Record<
    | "label"
    | "date"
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
) => ({
  scheduled: { repeatOn, missed },
  accounts: { arrange },
});

export const repeatChoicesWords: AreaTranslations = {
  en: words(
    {
      label: "On the",
      date: "Day {{day}}",
      dayLabel: "Which day",
      first: "First",
      second: "Second",
      third: "Third",
      fourth: "Fourth",
      last: "Last",
      day: "Day",
      weekday: "Weekday (Mon to Fri)",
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
  ),
  es: words(
    {
      label: "El",
      date: "Día {{day}}",
      dayLabel: "Qué día",
      first: "Primer",
      second: "Segundo",
      third: "Tercer",
      fourth: "Cuarto",
      last: "Último",
      day: "Día",
      weekday: "Día laborable (lun. a vie.)",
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
  ),
  zh: words(
    {
      label: "日期",
      date: "{{day}} 日",
      dayLabel: "哪一天",
      first: "第一个",
      second: "第二个",
      third: "第三个",
      fourth: "第四个",
      last: "最后一个",
      day: "自然日",
      weekday: "工作日（周一至周五）",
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
  ),
  nl: words(
    {
      label: "Op de",
      date: "Dag {{day}}",
      dayLabel: "Welke dag",
      first: "Eerste",
      second: "Tweede",
      third: "Derde",
      fourth: "Vierde",
      last: "Laatste",
      day: "Dag",
      weekday: "Werkdag (ma t/m vr)",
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
  ),
  ta: words(
    {
      label: "எந்த நாளில்",
      date: "{{day}}-ஆம் தேதி",
      dayLabel: "எந்த நாள்",
      first: "முதல்",
      second: "இரண்டாம்",
      third: "மூன்றாம்",
      fourth: "நான்காம்",
      last: "கடைசி",
      day: "நாள்",
      weekday: "வேலை நாள் (திங்கள் முதல் வெள்ளி)",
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
  ),
};
