import type { AreaTranslations } from "./types";

/**
 * Bill scanning (spec 036). Machine-written for es, zh, nl and ta: ask a
 * native speaker to review.
 */
export const billScan: AreaTranslations = {
  en: {
    billScan: {
      button: "Scan bill",
      reading: "Reading the bill…",
      infoLabel: "About scanning",
      info: "Reads the date, total and payee on this device and attaches the bill. Check the fields before saving.",
      failed: "This file could not be read.",
      alreadyAttached:
        "This bill is already attached to {{vendor}} on {{date}}.",
      check: "Please check: {{fields}}.",
      newPayee: "New payee; it is added when you save.",
      field: {
        date: "date",
        amount: "amount",
        payee: "payee",
      },
    },
  },
  es: {
    billScan: {
      button: "Escanear factura",
      reading: "Leyendo la factura…",
      infoLabel: "Sobre el escaneo",
      info: "Lee la fecha, el total y el beneficiario en este dispositivo y adjunta la factura. Revisa los campos antes de guardar.",
      failed: "No se pudo leer este archivo.",
      alreadyAttached: "Esta factura ya está adjunta a {{vendor}} el {{date}}.",
      check: "Revisa: {{fields}}.",
      newPayee: "Beneficiario nuevo; se añade al guardar.",
      field: {
        date: "fecha",
        amount: "importe",
        payee: "beneficiario",
      },
    },
  },
  nl: {
    billScan: {
      button: "Bon scannen",
      reading: "Bon wordt gelezen…",
      infoLabel: "Over scannen",
      info: "Leest de datum, het totaal en de begunstigde op dit apparaat en voegt de bon toe. Controleer de velden voordat je opslaat.",
      failed: "Dit bestand kon niet worden gelezen.",
      alreadyAttached: "Deze bon is al toegevoegd aan {{vendor}} op {{date}}.",
      check: "Controleer: {{fields}}.",
      newPayee: "Nieuwe ontvanger; wordt toegevoegd bij opslaan.",
      field: {
        date: "datum",
        amount: "bedrag",
        payee: "begunstigde",
      },
    },
  },
  zh: {
    billScan: {
      button: "扫描账单",
      reading: "正在读取账单…",
      infoLabel: "关于扫描",
      info: "在本设备上读取日期、总额和收款方，并附加账单。保存前请检查各字段。",
      failed: "无法读取此文件。",
      alreadyAttached: "此账单已附加到 {{date}} 的 {{vendor}}。",
      check: "请检查：{{fields}}。",
      newPayee: "新收款方；保存时会添加。",
      field: {
        date: "日期",
        amount: "金额",
        payee: "收款方",
      },
    },
  },
  ta: {
    billScan: {
      button: "பில்லை ஸ்கேன் செய்",
      reading: "பில் படிக்கப்படுகிறது…",
      infoLabel: "ஸ்கேன் பற்றி",
      info: "இந்தச் சாதனத்திலேயே தேதி, மொத்தம், பெறுநரைப் படித்து பில்லை இணைக்கிறது. சேமிக்கும் முன் புலங்களைச் சரிபார்க்கவும்.",
      failed: "இந்தக் கோப்பைப் படிக்க முடியவில்லை.",
      alreadyAttached:
        "இந்த பில் ஏற்கனவே {{date}} அன்று {{vendor}} உடன் இணைக்கப்பட்டுள்ளது.",
      check: "சரிபார்க்கவும்: {{fields}}.",
      newPayee: "புதிய பெறுநர்; சேமிக்கும்போது சேர்க்கப்படும்.",
      field: {
        date: "தேதி",
        amount: "தொகை",
        payee: "பெறுநர்",
      },
    },
  },
};
