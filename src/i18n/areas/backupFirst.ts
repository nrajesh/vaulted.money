import type { AreaTranslations } from "./types";

/**
 * The backup file saved before demo data, a reset or a replacing import.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const backupFirst: AreaTranslations = {
  en: {
    backupFirst: {
      title: "Save a backup first",
      body: "Your current data is about to be replaced. Choose a folder for a full backup, attached bills included. The app uses the same folder next time.",
      noFolders:
        "Your current data is about to be replaced, and this browser cannot save to a folder. Cancel and use Export under Backup & data first if you want to keep it.",
      plain: "The file is not encrypted, so choose a folder only you can open.",
      failed:
        "The backup could not be saved there. Nothing was changed. Choose another folder.",
      choose: "Choose folder and continue",
      skip: "Continue without a backup file",
      saved: "Backup saved: {{file}}",
      demoWarning:
        "Replaces all your data (ledgers, transactions, budgets) with demo data. A backup is saved first.",
    },
  },
  es: {
    backupFirst: {
      title: "Guarda primero una copia",
      body: "Tus datos actuales se van a reemplazar. Elige una carpeta para una copia completa, con las facturas adjuntas. La app usará la misma carpeta la próxima vez.",
      noFolders:
        "Tus datos actuales se van a reemplazar y este navegador no puede guardar en una carpeta. Si quieres conservarlos, cancela y usa antes Exportar en Copias y datos.",
      plain:
        "El archivo no está cifrado, así que elige una carpeta que solo tú puedas abrir.",
      failed:
        "No se pudo guardar la copia ahí. No se ha cambiado nada. Elige otra carpeta.",
      choose: "Elegir carpeta y continuar",
      skip: "Continuar sin archivo de copia",
      saved: "Copia guardada: {{file}}",
      demoWarning:
        "Reemplaza todos tus datos (libros, transacciones, presupuestos) por datos de demostración. Antes se guarda una copia.",
    },
  },
  zh: {
    backupFirst: {
      title: "请先保存备份",
      body: "当前数据即将被替换。请选择一个文件夹来保存完整备份（包括附加的账单）。应用下次会使用同一文件夹。",
      noFolders:
        "当前数据即将被替换，而此浏览器无法保存到文件夹。如需保留数据，请先取消，并在备份与数据中使用导出功能。",
      plain: "该文件未加密，请选择只有你能打开的文件夹。",
      failed: "无法将备份保存到该位置。未做任何更改。请选择其他文件夹。",
      choose: "选择文件夹并继续",
      skip: "不保存备份文件，继续",
      saved: "备份已保存：{{file}}",
      demoWarning:
        "用演示数据替换你的所有数据（账本、交易、预算）。会先保存一份备份。",
    },
  },
  nl: {
    backupFirst: {
      title: "Bewaar eerst een back-up",
      body: "Je huidige gegevens worden zo vervangen. Kies een map voor een volledige back-up, inclusief bijgevoegde bonnen. De app gebruikt de volgende keer dezelfde map.",
      noFolders:
        "Je huidige gegevens worden zo vervangen en deze browser kan niet in een map opslaan. Wil je ze bewaren, annuleer dan en gebruik eerst Exporteren bij Back-up en gegevens.",
      plain:
        "Het bestand is niet versleuteld, dus kies een map die alleen jij kunt openen.",
      failed:
        "De back-up kon daar niet worden opgeslagen. Er is niets gewijzigd. Kies een andere map.",
      choose: "Map kiezen en doorgaan",
      skip: "Doorgaan zonder back-upbestand",
      saved: "Back-up opgeslagen: {{file}}",
      demoWarning:
        "Vervangt al je gegevens (grootboeken, transacties, budgetten) door demogegevens. Eerst wordt een back-up opgeslagen.",
    },
  },
  ta: {
    backupFirst: {
      title: "முதலில் காப்புப்பிரதியைச் சேமிக்கவும்",
      body: "உங்கள் தற்போதைய தரவு மாற்றப்பட உள்ளது. இணைத்த பில்கள் உட்பட முழுக் காப்புப்பிரதிக்கான கோப்புறையைத் தேர்வுசெய்யவும். அடுத்த முறையும் அதே கோப்புறை பயன்படுத்தப்படும்.",
      noFolders:
        "உங்கள் தற்போதைய தரவு மாற்றப்பட உள்ளது; இந்த உலாவியால் கோப்புறையில் சேமிக்க முடியாது. தரவை வைத்திருக்க விரும்பினால், ரத்துசெய்து முதலில் ஏற்றுமதி செய்யவும்.",
      plain:
        "கோப்பு குறியாக்கம் செய்யப்படவில்லை, எனவே நீங்கள் மட்டும் திறக்கக்கூடிய கோப்புறையைத் தேர்வுசெய்யவும்.",
      failed:
        "காப்புப்பிரதியை அங்கே சேமிக்க முடியவில்லை. எதுவும் மாற்றப்படவில்லை. வேறு கோப்புறையைத் தேர்வுசெய்யவும்.",
      choose: "கோப்புறையைத் தேர்ந்து தொடரவும்",
      skip: "காப்புக் கோப்பு இல்லாமல் தொடரவும்",
      saved: "காப்புப்பிரதி சேமிக்கப்பட்டது: {{file}}",
      demoWarning:
        "உங்கள் எல்லாத் தரவும் (கணக்கேடுகள், பரிவர்த்தனைகள், பட்ஜெட்கள்) மாதிரித் தரவால் மாற்றப்படும். முதலில் காப்புப்பிரதி சேமிக்கப்படும்.",
    },
  },
};
