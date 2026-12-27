import type { AreaTranslations } from "./types";

/** Removing one date of a repeating entry. */
const words = (
  skip: string,
  skipped: string,
  pastDate: string,
  [frequency, endDate, receivedAmountRequired]: string[],
) => ({
  scheduled: {
    dialog: {
      errors: { pastDate, frequency, endDate },
      receivedAmountRequired,
    },
  },
  transactionsTable: { skipDate: skip },
  transactions: { skippedUpcoming: skipped },
});

export const upcomingSkipWords: AreaTranslations = {
  en: words(
    "Skip this date",
    "Skipped. To remove the whole series, delete it under Scheduled transactions.",
    "Choose today or a later date",
    [
      "Enter how often it repeats",
      "Must be after the start date",
      "Enter the amount that arrives",
    ],
  ),
  es: words(
    "Omitir esta fecha",
    "Omitida. Para quitar toda la serie, elimínala en Transacciones programadas.",
    "Elige hoy o una fecha posterior",
    [
      "Indica cada cuánto se repite",
      "Debe ser posterior a la fecha de inicio",
      "Introduce el importe que llega",
    ],
  ),
  zh: words(
    "跳过此日期",
    "已跳过。要删除整个系列，请在计划交易中删除。",
    "请选择今天或之后的日期",
    ["请输入重复频率", "必须晚于开始日期", "请输入到账金额"],
  ),
  nl: words(
    "Deze datum overslaan",
    "Overgeslagen. Verwijder de hele reeks onder Geplande transacties.",
    "Kies vandaag of een latere datum",
    [
      "Vul in hoe vaak het terugkomt",
      "Moet na de begindatum liggen",
      "Vul het bedrag in dat aankomt",
    ],
  ),
  ta: words(
    "இந்தத் தேதியைத் தவிர்",
    "தவிர்க்கப்பட்டது. முழுத் தொடரையும் நீக்க, திட்டமிட்ட பரிவர்த்தனைகளில் நீக்கவும்.",
    "இன்று அல்லது பிந்தைய தேதியைத் தேர்வுசெய்யவும்",
    [
      "எவ்வளவு இடைவெளியில் மீண்டும் வரும் என்பதை உள்ளிடவும்",
      "தொடக்கத் தேதிக்குப் பிறகு இருக்க வேண்டும்",
      "சென்றடையும் தொகையை உள்ளிடவும்",
    ],
  ),
};

/** The choice between one date and the whole series (DeleteSeriesDialog). */
const series = (
  title: string,
  aboutUpcoming: string,
  aboutPosted: string,
  aboutSeveral: string,
  [skipDate, onlyThis, onlyThese, deleteSeries, skipped]: string[],
) => ({
  scheduled: { page: { skipped } },
  dialogs: {
    series: {
      title,
      aboutUpcoming,
      aboutPosted,
      aboutSeveral,
      skipDate,
      onlyThis,
      onlyThese,
      deleteSeries,
    },
  },
});

export const deleteSeriesWords: AreaTranslations = {
  en: series(
    "This repeats on a schedule",
    "Skip only {{date}}, or delete the whole series, so it never comes back? Transactions already made stay.",
    "Delete only this transaction, or the whole series with it, so it never comes back? Earlier transactions stay.",
    "Some of the {{count}} you chose repeat on a schedule. Remove only these, or delete their series too, so they never come back? Earlier transactions stay.",
    [
      "Skip date",
      "Only this one",
      "Only these",
      "Delete series",
      "Skipped {{date}}",
    ],
  ),
  es: series(
    "Esto se repite según un programa",
    "¿Omitir solo {{date}} o eliminar toda la serie para que no vuelva? Las transacciones ya hechas se conservan.",
    "¿Eliminar solo esta transacción o también toda la serie para que no vuelva? Las transacciones anteriores se conservan.",
    "Algunas de las {{count}} elegidas se repiten según un programa. ¿Quitar solo estas o eliminar también sus series para que no vuelvan? Las transacciones anteriores se conservan.",
    [
      "Omitir fecha",
      "Solo esta",
      "Solo estas",
      "Eliminar serie",
      "Omitida: {{date}}",
    ],
  ),
  zh: series(
    "此项按计划重复",
    "只跳过 {{date}}，还是删除整个系列，不再重复？已生成的交易会保留。",
    "只删除这笔交易，还是连同整个系列一起删除，不再重复？之前的交易会保留。",
    "您选择的 {{count}} 项中有些按计划重复。只移除这些，还是连同其系列一起删除，不再重复？之前的交易会保留。",
    ["跳过日期", "仅此一笔", "仅这些", "删除系列", "已跳过 {{date}}"],
  ),
  nl: series(
    "Dit herhaalt zich volgens een planning",
    "Alleen {{date}} overslaan, of de hele reeks verwijderen zodat dit niet meer terugkomt? Transacties die al gemaakt zijn, blijven staan.",
    "Alleen deze transactie verwijderen, of ook de hele reeks zodat dit niet meer terugkomt? Eerdere transacties blijven staan.",
    "Sommige van de {{count}} gekozen transacties herhalen zich volgens een planning. Alleen deze verwijderen, of ook hun reeksen zodat ze niet meer terugkomen? Eerdere transacties blijven staan.",
    [
      "Datum overslaan",
      "Alleen deze",
      "Alleen deze",
      "Reeks verwijderen",
      "{{date}} overgeslagen",
    ],
  ),
  ta: series(
    "இது அட்டவணைப்படி மீண்டும் வரும்",
    "{{date}} மட்டும் தவிர்க்கவா, அல்லது மீண்டும் வராதபடி முழுத் தொடரையும் நீக்கவா? ஏற்கனவே பதிவான பரிவர்த்தனைகள் இருக்கும்.",
    "இந்தப் பரிவர்த்தனையை மட்டும் நீக்கவா, அல்லது மீண்டும் வராதபடி முழுத் தொடரையும் நீக்கவா? முந்தைய பரிவர்த்தனைகள் இருக்கும்.",
    "நீங்கள் தேர்ந்தெடுத்த {{count}} இல் சில அட்டவணைப்படி மீண்டும் வரும். இவற்றை மட்டும் நீக்கவா, அல்லது மீண்டும் வராதபடி அவற்றின் தொடர்களையும் நீக்கவா? முந்தைய பரிவர்த்தனைகள் இருக்கும்.",
    [
      "தேதியைத் தவிர்",
      "இது மட்டும்",
      "இவை மட்டும்",
      "தொடரை நீக்கு",
      "{{date}} தவிர்க்கப்பட்டது",
    ],
  ),
};

const wholeList = (selectWholeList: string) => ({
  budgets: { page: { selectWholeList } },
});

export const budgetPageWords: AreaTranslations = {
  en: wholeList("Select all {{count}} budgets"),
  es: wholeList("Seleccionar los {{count}} presupuestos"),
  zh: wholeList("选择全部 {{count}} 个预算"),
  nl: wholeList("Alle {{count}} budgetten selecteren"),
  ta: wholeList("அனைத்து {{count}} பட்ஜெட்டுகளையும் தேர்ந்தெடு"),
};

const clear = (word: string) => ({ common: { clear: word } });

export const clearWords: AreaTranslations = {
  en: clear("Clear"),
  es: clear("Borrar"),
  zh: clear("清除"),
  nl: clear("Wissen"),
  ta: clear("அழி"),
};
