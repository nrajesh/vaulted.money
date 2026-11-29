import type { AreaTranslations } from "./types";

/**
 * Choices offered when importing a CSV or a backup file. One line each, so
 * they fit a small phone.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const importOptions: AreaTranslations = {
  en: {
    importOptions: {
      into: "Into",
      chooseLedger: "Choose a ledger",
      newLedger: "+ New ledger",
      add: "Add",
      replace: "Replace transactions",
      removeUnused: "Remove unused payees & categories",
      tidied:
        "Removed: {{items}} unused items, {{budgets}} budgets. Schedules ended: {{schedules}}.",
      reset: "Reset Current Data",
      adds_one: "Adds {{count}} ledger. Yours stay.",
      adds_other: "Adds {{count}} ledgers. Yours stay.",
      replacesAll: "Replaces all current data.",
      otherVersion: "Made by another app version.",
      import: "Import",
      tidyFailed: "Imported, but the tidy-up failed.",
      title: "Import backup",
      imported: 'Imported {{count}} transactions into "{{name}}".',
      failed: "Import failed: {{message}}",
      done: "Data imported successfully!",
    },
  },
  es: {
    importOptions: {
      into: "En",
      chooseLedger: "Elige un libro",
      newLedger: "+ Libro nuevo",
      add: "Añadir",
      replace: "Reemplazar transacciones",
      removeUnused: "Quitar beneficiarios y categorías sin uso",
      tidied:
        "Quitados: {{items}} sin uso, {{budgets}} presupuestos. Programaciones finalizadas: {{schedules}}.",
      reset: "Borrar datos actuales",
      adds_one: "Añade {{count}} libro. Los tuyos se quedan.",
      adds_other: "Añade {{count}} libros. Los tuyos se quedan.",
      replacesAll: "Reemplaza todos los datos actuales.",
      otherVersion: "Hecho con otra versión de la app.",
      import: "Importar",
      tidyFailed: "Importado, pero falló la limpieza.",
      title: "Importar copia",
      imported: "{{count}} transacciones importadas en «{{name}}».",
      failed: "Error al importar: {{message}}",
      done: "¡Datos importados!",
    },
  },
  zh: {
    importOptions: {
      into: "导入到",
      chooseLedger: "选择账本",
      newLedger: "+ 新账本",
      add: "追加",
      replace: "替换交易",
      removeUnused: "删除未使用的收款人和类别",
      tidied:
        "已删除：{{items}} 项未使用内容、{{budgets}} 个预算。已结束定期计划：{{schedules}}。",
      reset: "清除当前数据",
      adds_one: "添加 {{count}} 个账本，现有账本保留。",
      adds_other: "添加 {{count}} 个账本，现有账本保留。",
      replacesAll: "替换当前所有数据。",
      otherVersion: "由其他版本的应用生成。",
      import: "导入",
      tidyFailed: "已导入，但清理失败。",
      title: "导入备份",
      imported: '已将 {{count}} 笔交易导入"{{name}}"。',
      failed: "导入失败：{{message}}",
      done: "数据导入成功！",
    },
  },
  nl: {
    importOptions: {
      into: "Naar",
      chooseLedger: "Kies een grootboek",
      newLedger: "+ Nieuw grootboek",
      add: "Toevoegen",
      replace: "Transacties vervangen",
      removeUnused: "Ongebruikte begunstigden en categorieën wissen",
      tidied:
        "Gewist: {{items}} ongebruikte items, {{budgets}} budgetten. Schema's beëindigd: {{schedules}}.",
      reset: "Huidige gegevens wissen",
      adds_one: "Voegt {{count}} grootboek toe. Het jouwe blijft.",
      adds_other: "Voegt {{count}} grootboeken toe. De jouwe blijven.",
      replacesAll: "Vervangt alle huidige gegevens.",
      otherVersion: "Gemaakt met een andere appversie.",
      import: "Importeren",
      tidyFailed: "Geïmporteerd, maar opruimen mislukte.",
      title: "Back-up importeren",
      imported: '{{count}} transacties geïmporteerd in "{{name}}".',
      failed: "Importeren mislukt: {{message}}",
      done: "Gegevens geïmporteerd!",
    },
  },
  ta: {
    importOptions: {
      into: "இதில்",
      chooseLedger: "கணக்கேட்டைத் தேர்ந்தெடுங்கள்",
      newLedger: "+ புதிய கணக்கேடு",
      add: "சேர்",
      replace: "பரிவர்த்தனைகளை மாற்று",
      removeUnused: "பயன்படாத பெறுநர், வகைகளை நீக்கு",
      tidied:
        "நீக்கப்பட்டவை: பயன்படாத {{items}}, பட்ஜெட்கள் {{budgets}}. முடிந்த அட்டவணைகள்: {{schedules}}.",
      reset: "தற்போதைய தரவை அழி",
      adds_one: "{{count}} கணக்கேடு சேரும். உங்களுடையவை இருக்கும்.",
      adds_other: "{{count}} கணக்கேடுகள் சேரும். உங்களுடையவை இருக்கும்.",
      replacesAll: "தற்போதைய எல்லாத் தரவும் மாற்றப்படும்.",
      otherVersion: "வேறொரு செயலிப் பதிப்பில் உருவானது.",
      import: "இறக்குமதி",
      tidyFailed: "இறக்குமதியானது; சுத்தம் செய்தல் தோல்வி.",
      title: "காப்புப்பிரதி இறக்குமதி",
      imported: '"{{name}}" இல் {{count}} பரிவர்த்தனைகள் இறக்குமதியாயின.',
      failed: "இறக்குமதி தோல்வி: {{message}}",
      done: "தரவு இறக்குமதியானது!",
    },
  },
};
