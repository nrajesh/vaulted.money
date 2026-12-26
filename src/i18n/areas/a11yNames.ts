import type { AreaTranslations } from "./types";

/** Names that tell repeated controls apart for screen readers. */
const words = (editNamed: string, unlinkNamed: string, rateFor: string) => ({
  management: { actions: { editNamed } },
  transactionsTable: { unlinkNamed },
  currencies: { rateFor },
});

export const a11yNameWords: AreaTranslations = {
  en: words(
    "Edit {{name}}",
    "Unlink transfer: {{name}}",
    "Exchange rate for {{code}}",
  ),
  es: words(
    "Editar {{name}}",
    "Desvincular transferencia: {{name}}",
    "Tipo de cambio de {{code}}",
  ),
  zh: words("编辑 {{name}}", "取消关联转账：{{name}}", "{{code}} 的汇率"),
  nl: words(
    "{{name}} bewerken",
    "Overboeking ontkoppelen: {{name}}",
    "Wisselkoers voor {{code}}",
  ),
  ta: words(
    "{{name}} ஐத் திருத்து",
    "பரிமாற்ற இணைப்பை நீக்கு: {{name}}",
    "{{code}} மாற்று விகிதம்",
  ),
};
