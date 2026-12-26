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
      tidiedItems: "Unused payees and categories removed: {{items}}.",
      tidiedBudgets: "Budgets removed: {{budgets}}.",
      tidiedSchedules: "Schedules ended: {{schedules}}.",
      replacesEverywhere:
        "Replaces all current data, here and on the devices you sync with. A copy is kept in your sync folder.",
      reset: "Reset current data",
      adds_one: "Adds {{count}} ledger. Yours stay.",
      adds_other: "Adds {{count}} ledgers. Yours stay.",
      replacesAll: "Replaces all current data.",
      otherVersion: "Made by another app version.",
      import: "Import",
      tidyFailed: "Imported, but the tidy-up failed.",
      title: "Import backup",
      imported: 'Imported {{count}} transactions into "{{name}}".',
      failed: "Import failed: {{message}}",
      doneCounts:
        "Import complete. Ledgers: {{ledgers}}. Transactions: {{transactions}}.",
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
      tidiedItems: "Beneficiarios y categorías sin uso quitados: {{items}}.",
      tidiedBudgets: "Presupuestos quitados: {{budgets}}.",
      tidiedSchedules: "Programaciones finalizadas: {{schedules}}.",
      replacesEverywhere:
        "Reemplaza todos los datos actuales, aquí y en los dispositivos que sincronizas. Se guarda una copia en tu carpeta de sincronización.",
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
      doneCounts:
        "Importación completa. Libros: {{ledgers}}. Transacciones: {{transactions}}.",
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
      tidiedItems: "已删除未使用的收款人和类别：{{items}}。",
      tidiedBudgets: "已删除预算：{{budgets}}。",
      tidiedSchedules: "已结束定期计划：{{schedules}}。",
      replacesEverywhere:
        "替换当前所有数据，包括与你同步的其他设备上的数据。同步文件夹中会保留一份副本。",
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
      doneCounts: "导入完成。账本：{{ledgers}}。交易：{{transactions}}。",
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
      tidiedItems: "Ongebruikte begunstigden en categorieën gewist: {{items}}.",
      tidiedBudgets: "Budgetten gewist: {{budgets}}.",
      tidiedSchedules: "Schema's beëindigd: {{schedules}}.",
      replacesEverywhere:
        "Vervangt alle huidige gegevens, hier en op de apparaten waarmee je synchroniseert. Er blijft een kopie in je synchronisatiemap.",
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
      doneCounts:
        "Import voltooid. Grootboeken: {{ledgers}}. Transacties: {{transactions}}.",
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
      tidiedItems: "பயன்படாத பெறுநர்களும் வகைகளும் நீக்கப்பட்டன: {{items}}.",
      tidiedBudgets: "நீக்கப்பட்ட பட்ஜெட்கள்: {{budgets}}.",
      tidiedSchedules: "முடிந்த அட்டவணைகள்: {{schedules}}.",
      replacesEverywhere:
        "இங்கும் நீங்கள் ஒத்திசைக்கும் சாதனங்களிலும் உள்ள எல்லாத் தரவும் மாற்றப்படும். ஒரு நகல் உங்கள் ஒத்திசைவுக் கோப்புறையில் வைக்கப்படும்.",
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
      doneCounts:
        "இறக்குமதி முடிந்தது. கணக்கேடுகள்: {{ledgers}}. பரிவர்த்தனைகள்: {{transactions}}.",
    },
  },
};
