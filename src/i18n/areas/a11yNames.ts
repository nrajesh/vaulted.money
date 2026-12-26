import type { AreaTranslations } from "./types";

/** Names that tell repeated controls apart for screen readers. */
const words = (
  editNamed: string,
  unlinkNamed: string,
  rateFor: string,
  [showOnlyPayee, showOnlyCategory, showOnlyAccount]: string[],
) => ({
  management: { actions: { editNamed } },
  transactionsTable: {
    unlinkNamed,
    showOnlyPayee,
    showOnlyCategory,
    showOnlyAccount,
  },
  currencies: { rateFor },
});

export const a11yNameWords: AreaTranslations = {
  en: words(
    "Edit {{name}}",
    "Unlink transfer: {{name}}",
    "Exchange rate for {{code}}",
    [
      "Show only this payee",
      "Show only this category",
      "Show only this account",
    ],
  ),
  es: words(
    "Editar {{name}}",
    "Desvincular transferencia: {{name}}",
    "Tipo de cambio de {{code}}",
    [
      "Ver solo este beneficiario",
      "Ver solo esta categoría",
      "Ver solo esta cuenta",
    ],
  ),
  zh: words("编辑 {{name}}", "取消关联转账：{{name}}", "{{code}} 的汇率", [
    "只看此收款方",
    "只看此类别",
    "只看此账户",
  ]),
  nl: words(
    "{{name}} bewerken",
    "Overboeking ontkoppelen: {{name}}",
    "Wisselkoers voor {{code}}",
    [
      "Alleen deze begunstigde tonen",
      "Alleen deze categorie tonen",
      "Alleen deze rekening tonen",
    ],
  ),
  ta: words(
    "{{name}} ஐத் திருத்து",
    "பரிமாற்ற இணைப்பை நீக்கு: {{name}}",
    "{{code}} மாற்று விகிதம்",
    [
      "இந்தப் பெறுநரை மட்டும் காட்டு",
      "இந்த வகையை மட்டும் காட்டு",
      "இந்தக் கணக்கை மட்டும் காட்டு",
    ],
  ),
};
