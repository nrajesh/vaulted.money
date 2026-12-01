import type { AreaTranslations } from "./types";

/**
 * The duplicate warning before an import, where categories came from, and the
 * "delete all transactions" history entry.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const importDuplicates: AreaTranslations = {
  en: {
    transferKeep: {
      keep: "Keep my categories",
      keepOn:
        "Reports still count them under those categories. Blank ones become Transfer.",
      keepOff: "Both sides become Transfer and reports leave them out.",
    },
    importDuplicates: {
      title: "Some rows are already here",
      body: "Rows that match a transaction in this ledger: {{count}} of {{total}}. They have the same date, account, payee and amount.",
      skip: "Skip those",
      all: "Import all",
      cancel: "Cancel",
      nothingNew: "Nothing new to import.",
    },
    categorizeSources: {
      summary:
        "Payees copied from your history: {{copied}}. Sent to AI: {{asked}}.",
    },
    changeHistory: { deletedAll: "Delete all transactions" },
  },
  es: {
    transferKeep: {
      keep: "Conservar mis categorías",
      keepOn:
        "Los informes las siguen contando en esas categorías. Las vacías pasan a Transferencia.",
      keepOff: "Ambos lados pasan a Transferencia y los informes los omiten.",
    },
    importDuplicates: {
      title: "Algunas filas ya están aquí",
      body: "Filas que coinciden con una transacción de este libro: {{count}} de {{total}}. Tienen la misma fecha, cuenta, beneficiario e importe.",
      skip: "Omitirlas",
      all: "Importar todo",
      cancel: "Cancelar",
      nothingNew: "No hay nada nuevo que importar.",
    },
    categorizeSources: {
      summary:
        "Beneficiarios copiados de tu historial: {{copied}}. Enviados a la IA: {{asked}}.",
    },
    changeHistory: { deletedAll: "Eliminar todas las transacciones" },
  },
  zh: {
    transferKeep: {
      keep: "保留我的分类",
      keepOn: "报表仍按这些分类统计。未分类的将变为“转账”。",
      keepOff: "两边都变为“转账”，报表不计入。",
    },
    importDuplicates: {
      title: "部分行已存在",
      body: "与本账本中交易匹配的行：{{total}} 行中有 {{count}} 行。日期、账户、收款方和金额相同。",
      skip: "跳过这些",
      all: "全部导入",
      cancel: "取消",
      nothingNew: "没有可导入的新内容。",
    },
    categorizeSources: {
      summary: "从历史记录复制的收款方：{{copied}}。发送给 AI：{{asked}}。",
    },
    changeHistory: { deletedAll: "删除所有交易" },
  },
  nl: {
    transferKeep: {
      keep: "Mijn categorieën behouden",
      keepOn:
        "Rapporten tellen ze nog onder die categorieën. Lege worden Overboeking.",
      keepOff: "Beide kanten worden Overboeking en rapporten laten ze weg.",
    },
    importDuplicates: {
      title: "Sommige rijen staan er al",
      body: "Rijen die overeenkomen met een transactie in dit grootboek: {{count}} van {{total}}. Datum, rekening, begunstigde en bedrag zijn gelijk.",
      skip: "Die overslaan",
      all: "Alles importeren",
      cancel: "Annuleren",
      nothingNew: "Niets nieuws om te importeren.",
    },
    categorizeSources: {
      summary:
        "Begunstigden overgenomen uit je geschiedenis: {{copied}}. Naar AI gestuurd: {{asked}}.",
    },
    changeHistory: { deletedAll: "Alle transacties verwijderen" },
  },
  ta: {
    transferKeep: {
      keep: "எனது வகைகளை வைத்திரு",
      keepOn: "அறிக்கைகள் அவற்றை அந்த வகைகளிலேயே கணக்கிடும். வெற்றானவை பரிமாற்றம் ஆகும்.",
      keepOff: "இரு பக்கங்களும் பரிமாற்றம் ஆகும்; அறிக்கைகள் அவற்றை விட்டுவிடும்.",
    },
    importDuplicates: {
      title: "சில வரிசைகள் ஏற்கனவே உள்ளன",
      body: "இந்தப் பேரேட்டில் உள்ள பரிவர்த்தனையுடன் பொருந்தும் வரிசைகள்: {{total}} இல் {{count}}. தேதி, கணக்கு, பெறுநர், தொகை ஒன்றே.",
      skip: "அவற்றைத் தவிர்",
      all: "அனைத்தையும் இறக்குமதி செய்",
      cancel: "ரத்து செய்",
      nothingNew: "இறக்குமதி செய்யப் புதிதாக எதுவும் இல்லை.",
    },
    categorizeSources: {
      summary:
        "உங்கள் வரலாற்றிலிருந்து நகலெடுத்த பெறுநர்கள்: {{copied}}. AI க்கு அனுப்பியவை: {{asked}}.",
    },
    changeHistory: { deletedAll: "அனைத்து பரிவர்த்தனைகளையும் நீக்கு" },
  },
};
