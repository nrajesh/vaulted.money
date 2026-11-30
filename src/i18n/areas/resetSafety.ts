import type { AreaTranslations } from "./types";

/**
 * The reset safety net and where an auto-filled category came from.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const resetSafety: AreaTranslations = {
  en: {
    resetSafety: {
      body: "All ledgers and everything in them will be removed from this device.",
      keep: "Keep a safety copy on this device",
      kept: "You can restore it from the ledgers screen.",
      erased:
        "This removes the safety copies too. It can't be undone without a backup file.",
      saveFile: "Save a backup file first",
      found:
        "Your data was reset. A safety copy from {{date}} is kept on this device.",
      restore: "Restore what you had",
      confirmTitle: "Restore what you had?",
      confirmBody:
        "The ledgers from before the reset come back. Scheduled backups need setting up again.",
      confirm: "Restore",
    },
    categorySource: {
      copiedTitle: "Copied from an earlier transaction",
      copiedBody: "Same payee. Category: {{category}}",
    },
  },
  es: {
    resetSafety: {
      body: "Todos los libros y su contenido se eliminarán de este dispositivo.",
      keep: "Guardar una copia de seguridad en este dispositivo",
      kept: "Puedes restaurarla desde la pantalla de libros.",
      erased:
        "También elimina las copias de seguridad. No se puede deshacer sin un archivo de respaldo.",
      saveFile: "Guardar primero un archivo de respaldo",
      found:
        "Tus datos se restablecieron. Hay una copia del {{date}} en este dispositivo.",
      restore: "Restaurar lo que tenías",
      confirmTitle: "¿Restaurar lo que tenías?",
      confirmBody:
        "Vuelven los libros anteriores al restablecimiento. Hay que configurar de nuevo las copias programadas.",
      confirm: "Restaurar",
    },
    categorySource: {
      copiedTitle: "Copiado de una transacción anterior",
      copiedBody: "Mismo beneficiario. Categoría: {{category}}",
    },
  },
  zh: {
    resetSafety: {
      body: "所有账本及其内容将从此设备中删除。",
      keep: "在此设备上保留安全副本",
      kept: "可以在账本界面恢复它。",
      erased: "安全副本也会删除。没有备份文件将无法撤销。",
      saveFile: "先保存备份文件",
      found: "数据已重置。此设备上保留了 {{date}} 的安全副本。",
      restore: "恢复原有数据",
      confirmTitle: "恢复原有数据？",
      confirmBody: "重置前的账本将恢复。定时备份需要重新设置。",
      confirm: "恢复",
    },
    categorySource: {
      copiedTitle: "已从以前的交易复制",
      copiedBody: "同一收款人。类别：{{category}}",
    },
  },
  nl: {
    resetSafety: {
      body: "Alle grootboeken en hun inhoud worden van dit apparaat verwijderd.",
      keep: "Een veiligheidskopie op dit apparaat bewaren",
      kept: "Je kunt die terugzetten vanuit het grootboekenscherm.",
      erased:
        "Dit verwijdert ook de veiligheidskopieën. Zonder back-upbestand is het niet terug te draaien.",
      saveFile: "Eerst een back-upbestand opslaan",
      found:
        "Je gegevens zijn gewist. Op dit apparaat staat een veiligheidskopie van {{date}}.",
      restore: "Terugzetten wat je had",
      confirmTitle: "Terugzetten wat je had?",
      confirmBody:
        "De grootboeken van vóór de reset komen terug. Geplande back-ups moet je opnieuw instellen.",
      confirm: "Terugzetten",
    },
    categorySource: {
      copiedTitle: "Overgenomen van een eerdere transactie",
      copiedBody: "Dezelfde begunstigde. Categorie: {{category}}",
    },
  },
  ta: {
    resetSafety: {
      body: "அனைத்துப் பேரேடுகளும் அவற்றின் உள்ளடக்கமும் இச்சாதனத்திலிருந்து நீக்கப்படும்.",
      keep: "இச்சாதனத்தில் பாதுகாப்பு நகலை வைத்திரு",
      kept: "பேரேடுகள் திரையிலிருந்து அதை மீட்டெடுக்கலாம்.",
      erased:
        "பாதுகாப்பு நகல்களும் நீக்கப்படும். காப்புக் கோப்பு இல்லாமல் திரும்பப் பெற முடியாது.",
      saveFile: "முதலில் காப்புக் கோப்பைச் சேமி",
      found:
        "உங்கள் தரவு மீட்டமைக்கப்பட்டது. {{date}} நாளின் பாதுகாப்பு நகல் இச்சாதனத்தில் உள்ளது.",
      restore: "முன்பிருந்ததை மீட்டெடு",
      confirmTitle: "முன்பிருந்ததை மீட்டெடுக்கவா?",
      confirmBody:
        "மீட்டமைப்புக்கு முந்தைய பேரேடுகள் திரும்பும். திட்டமிட்ட காப்புகளை மீண்டும் அமைக்க வேண்டும்.",
      confirm: "மீட்டெடு",
    },
    categorySource: {
      copiedTitle: "முந்தைய பரிவர்த்தனையிலிருந்து நகலெடுக்கப்பட்டது",
      copiedBody: "அதே பெறுநர். வகை: {{category}}",
    },
  },
};
