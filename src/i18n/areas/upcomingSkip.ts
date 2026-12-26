import type { AreaTranslations } from "./types";

/** Removing one date of a repeating entry. */
const words = (skip: string, skipped: string, pastDate: string) => ({
  scheduled: { dialog: { errors: { pastDate } } },
  transactionsTable: { skipDate: skip },
  transactions: { skippedUpcoming: skipped },
});

export const upcomingSkipWords: AreaTranslations = {
  en: words(
    "Skip this date",
    "Skipped. To remove the whole series, delete it under Upcoming bills.",
    "Choose today or a later date",
  ),
  es: words(
    "Omitir esta fecha",
    "Omitida. Para quitar toda la serie, elimínala en Próximos pagos.",
    "Elige hoy o una fecha posterior",
  ),
  zh: words(
    "跳过此日期",
    "已跳过。要删除整个系列，请在即将到期账单中删除。",
    "请选择今天或之后的日期",
  ),
  nl: words(
    "Deze datum overslaan",
    "Overgeslagen. Verwijder de hele reeks onder Komende rekeningen.",
    "Kies vandaag of een latere datum",
  ),
  ta: words(
    "இந்தத் தேதியைத் தவிர்",
    "தவிர்க்கப்பட்டது. முழுத் தொடரையும் நீக்க, வரவிருக்கும் கட்டணங்களில் நீக்கவும்.",
    "இன்று அல்லது பிந்தைய தேதியைத் தேர்வுசெய்யவும்",
  ),
};
