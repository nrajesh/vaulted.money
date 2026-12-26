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
