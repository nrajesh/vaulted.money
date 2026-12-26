import type { AreaTranslations } from "./types";

/** Removing one date of a repeating entry. */
const words = (skip: string, skipped: string) => ({
  transactionsTable: { skipDate: skip },
  transactions: { skippedUpcoming: skipped },
});

export const upcomingSkipWords: AreaTranslations = {
  en: words(
    "Skip this date",
    "Skipped. To remove the whole series, delete it under Upcoming bills.",
  ),
  es: words(
    "Omitir esta fecha",
    "Omitida. Para quitar toda la serie, elimínala en Próximos pagos.",
  ),
  zh: words("跳过此日期", "已跳过。要删除整个系列，请在即将到期账单中删除。"),
  nl: words(
    "Deze datum overslaan",
    "Overgeslagen. Verwijder de hele reeks onder Komende rekeningen.",
  ),
  ta: words(
    "இந்தத் தேதியைத் தவிர்",
    "தவிர்க்கப்பட்டது. முழுத் தொடரையும் நீக்க, வரவிருக்கும் கட்டணங்களில் நீக்கவும்.",
  ),
};
