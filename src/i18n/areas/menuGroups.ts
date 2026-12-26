import type { AreaTranslations } from "./types";

/** The two folded groups in a transaction's menu. */
const words = (changeDate: string, showOnly: string) => ({
  transactionsTable: { changeDate, showOnly },
});

export const menuGroupWords: AreaTranslations = {
  en: words("Change date", "Show only"),
  es: words("Cambiar fecha", "Mostrar solo"),
  zh: words("更改日期", "仅显示"),
  nl: words("Datum wijzigen", "Alleen tonen"),
  ta: words("தேதியை மாற்று", "இதை மட்டும் காட்டு"),
};
