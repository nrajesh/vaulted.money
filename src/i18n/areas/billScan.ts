import type { AreaTranslations } from "./types";

/**
 * Bill scanning (spec 036). Machine-written for es, zh, nl and ta: ask a
 * native speaker to review.
 */
export const billScan: AreaTranslations = {
  en: {
    billScan: {
      batch: {
        title: "Scan bills",
        menuAbout: "Add several bills at once from photos or PDFs",
        info: "Bills are read one by one on this device. Check each row; nothing is added until you choose Add.",
        pickAbout: "Pick the photos or PDFs of your bills.",
        reviewAbout:
          "Rows marked Check first need you. Untick a row to leave it out.",
        pickFiles: "Choose bills",
        pickFolder: "Choose a folder",
        progress: "Reading bill {{done}} of {{total}}…",
        stop: "Stop and review",
        account: "Paid from",
        category: "Category",
        include: "Add {{name}}",
        checkBadge: "Check",
        tooLarge: "Over 25 MB; left out.",
        sameInBatch: "The same file is in this batch already.",
        lookalike:
          "A purchase with the same date, payee and amount exists. Repeat purchases happen, so it stays ticked.",
        incomplete_one: "Fill in or untick {{count}} row.",
        incomplete_other: "Fill in or untick {{count}} rows.",
        add_one: "Add {{count}} transaction",
        add_other: "Add {{count}} transactions",
        added_one: "Added {{count}} transaction. Undo it in Change history.",
        added_other:
          "Added {{count}} transactions. Undo them in Change history.",
        billsFailed_one: "{{count}} bill could not be attached.",
        billsFailed_other: "{{count}} bills could not be attached.",
        saveFailed: "The transactions could not be added.",
      },
      button: "Scan bill",
      reading: "Reading the bill…",
      infoLabel: "About scanning",
      info: "Reads the date, total and payee on this device and attaches the bill. Check the fields before saving.",
      failed: "This file could not be read.",
      alreadyAttached:
        "This bill is already attached to {{vendor}} on {{date}}.",
      check: "Please check: {{fields}}.",
      field: {
        date: "date",
        amount: "amount",
        payee: "payee",
      },
    },
  },
  es: {
    billScan: {
      batch: {
        title: "Escanear facturas",
        menuAbout: "Añade varias facturas a la vez desde fotos o PDF",
        info: "Las facturas se leen una a una en este dispositivo. Revisa cada fila; no se añade nada hasta que elijas Añadir.",
        pickAbout: "Elige las fotos o PDF de tus facturas.",
        reviewAbout:
          "Las filas marcadas Revisar te necesitan primero. Desmarca una fila para dejarla fuera.",
        pickFiles: "Elegir facturas",
        pickFolder: "Elegir una carpeta",
        progress: "Leyendo factura {{done}} de {{total}}…",
        stop: "Parar y revisar",
        account: "Pagado desde",
        category: "Categoría",
        include: "Añadir {{name}}",
        checkBadge: "Revisar",
        tooLarge: "Más de 25 MB; se deja fuera.",
        sameInBatch: "El mismo archivo ya está en este lote.",
        lookalike:
          "Ya existe una compra con la misma fecha, beneficiario e importe. Las compras repetidas ocurren, así que sigue marcada.",
        incomplete_one: "Completa o desmarca {{count}} fila.",
        incomplete_other: "Completa o desmarca {{count}} filas.",
        add_one: "Añadir {{count}} transacción",
        add_other: "Añadir {{count}} transacciones",
        added_one:
          "Se añadió {{count}} transacción. Puedes deshacerlo en Historial de cambios.",
        added_other:
          "Se añadieron {{count}} transacciones. Puedes deshacerlo en Historial de cambios.",
        billsFailed_one: "No se pudo adjuntar {{count}} factura.",
        billsFailed_other: "No se pudieron adjuntar {{count}} facturas.",
        saveFailed: "No se pudieron añadir las transacciones.",
      },
      button: "Escanear factura",
      reading: "Leyendo la factura…",
      infoLabel: "Sobre el escaneo",
      info: "Lee la fecha, el total y el beneficiario en este dispositivo y adjunta la factura. Revisa los campos antes de guardar.",
      failed: "No se pudo leer este archivo.",
      alreadyAttached: "Esta factura ya está adjunta a {{vendor}} el {{date}}.",
      check: "Revisa: {{fields}}.",
      field: {
        date: "fecha",
        amount: "importe",
        payee: "beneficiario",
      },
    },
  },
  nl: {
    billScan: {
      batch: {
        title: "Bonnen scannen",
        menuAbout: "Voeg meerdere bonnen tegelijk toe vanuit foto's of pdf's",
        info: "Bonnen worden één voor één op dit apparaat gelezen. Controleer elke rij; er wordt niets toegevoegd tot je Toevoegen kiest.",
        pickAbout: "Kies de foto's of pdf's van je bonnen.",
        reviewAbout:
          "Rijen met Controleren hebben je eerst nodig. Vink een rij uit om hem over te slaan.",
        pickFiles: "Bonnen kiezen",
        pickFolder: "Map kiezen",
        progress: "Bon {{done}} van {{total}} wordt gelezen…",
        stop: "Stoppen en controleren",
        account: "Betaald vanaf",
        category: "Categorie",
        include: "{{name}} toevoegen",
        checkBadge: "Controleren",
        tooLarge: "Groter dan 25 MB; overgeslagen.",
        sameInBatch: "Hetzelfde bestand zit al in deze reeks.",
        lookalike:
          "Er is al een aankoop met dezelfde datum, begunstigde en hetzelfde bedrag. Herhaalaankopen komen voor, dus hij blijft aangevinkt.",
        incomplete_one: "Vul {{count}} rij aan of vink hem uit.",
        incomplete_other: "Vul {{count}} rijen aan of vink ze uit.",
        add_one: "{{count}} transactie toevoegen",
        add_other: "{{count}} transacties toevoegen",
        added_one:
          "{{count}} transactie toegevoegd. Maak het ongedaan in Wijzigingsgeschiedenis.",
        added_other:
          "{{count}} transacties toegevoegd. Maak het ongedaan in Wijzigingsgeschiedenis.",
        billsFailed_one: "{{count}} bon kon niet worden bijgevoegd.",
        billsFailed_other: "{{count}} bonnen konden niet worden bijgevoegd.",
        saveFailed: "De transacties konden niet worden toegevoegd.",
      },
      button: "Bon scannen",
      reading: "Bon wordt gelezen…",
      infoLabel: "Over scannen",
      info: "Leest de datum, het totaal en de begunstigde op dit apparaat en voegt de bon toe. Controleer de velden voordat je opslaat.",
      failed: "Dit bestand kon niet worden gelezen.",
      alreadyAttached: "Deze bon is al toegevoegd aan {{vendor}} op {{date}}.",
      check: "Controleer: {{fields}}.",
      field: {
        date: "datum",
        amount: "bedrag",
        payee: "begunstigde",
      },
    },
  },
  zh: {
    billScan: {
      batch: {
        title: "扫描多张账单",
        menuAbout: "从照片或 PDF 一次添加多张账单",
        info: "账单在本设备上逐张读取。请检查每一行；选择“添加”之前不会添加任何内容。",
        pickAbout: "选择账单的照片或 PDF。",
        reviewAbout: "标有“检查”的行需要你先处理。取消勾选可跳过该行。",
        pickFiles: "选择账单",
        pickFolder: "选择文件夹",
        progress: "正在读取第 {{done}} 张，共 {{total}} 张…",
        stop: "停止并检查",
        account: "付款账户",
        category: "类别",
        include: "添加 {{name}}",
        checkBadge: "检查",
        tooLarge: "超过 25 MB，已跳过。",
        sameInBatch: "此批中已有相同的文件。",
        lookalike:
          "已有日期、收款方和金额都相同的购买记录。重复购买很常见，因此仍保持勾选。",
        incomplete_other: "请填写或取消勾选 {{count}} 行。",
        add_other: "添加 {{count}} 笔交易",
        added_other: "已添加 {{count}} 笔交易。可在更改历史中撤销。",
        billsFailed_other: "有 {{count}} 张账单无法附加。",
        saveFailed: "无法添加这些交易。",
      },
      button: "扫描账单",
      reading: "正在读取账单…",
      infoLabel: "关于扫描",
      info: "在本设备上读取日期、总额和收款方，并附加账单。保存前请检查各字段。",
      failed: "无法读取此文件。",
      alreadyAttached: "此账单已附加到 {{date}} 的 {{vendor}}。",
      check: "请检查：{{fields}}。",
      field: {
        date: "日期",
        amount: "金额",
        payee: "收款方",
      },
    },
  },
  ta: {
    billScan: {
      batch: {
        title: "பில்களை ஸ்கேன் செய்",
        menuAbout:
          "புகைப்படங்கள் அல்லது PDF-களிலிருந்து பல பில்களை ஒரே நேரத்தில் சேர்க்கவும்",
        info: "பில்கள் இந்தச் சாதனத்திலேயே ஒவ்வொன்றாகப் படிக்கப்படும். ஒவ்வொரு வரிசையையும் சரிபார்க்கவும்; சேர் என்பதைத் தேர்ந்தெடுக்கும் வரை எதுவும் சேர்க்கப்படாது.",
        pickAbout: "உங்கள் பில்களின் புகைப்படங்கள் அல்லது PDF-களைத் தேர்ந்தெடுக்கவும்.",
        reviewAbout:
          "சரிபார் எனக் குறிக்கப்பட்ட வரிசைகளை முதலில் பார்க்கவும். ஒரு வரிசையைத் தவிர்க்க அதன் குறியை நீக்கவும்.",
        pickFiles: "பில்களைத் தேர்ந்தெடு",
        pickFolder: "கோப்புறையைத் தேர்ந்தெடு",
        progress: "{{total}} இல் {{done}} வது பில் படிக்கப்படுகிறது…",
        stop: "நிறுத்திச் சரிபார்",
        account: "செலுத்திய கணக்கு",
        category: "வகை",
        include: "{{name}} ஐச் சேர்",
        checkBadge: "சரிபார்",
        tooLarge: "25 MB-க்கு மேல்; தவிர்க்கப்பட்டது.",
        sameInBatch: "இதே கோப்பு இந்தத் தொகுப்பில் ஏற்கனவே உள்ளது.",
        lookalike:
          "அதே தேதி, பெறுநர், தொகையுடன் ஒரு வாங்குதல் ஏற்கனவே உள்ளது. மீண்டும் வாங்குவது நடக்கும், எனவே இது குறியுடன் இருக்கும்.",
        incomplete_one: "{{count}} வரிசையை நிரப்பவும் அல்லது குறியை நீக்கவும்.",
        incomplete_other: "{{count}} வரிசைகளை நிரப்பவும் அல்லது குறியை நீக்கவும்.",
        add_one: "{{count}} பரிவர்த்தனையைச் சேர்",
        add_other: "{{count}} பரிவர்த்தனைகளைச் சேர்",
        added_one:
          "{{count}} பரிவர்த்தனை சேர்க்கப்பட்டது. மாற்ற வரலாற்றில் இதைச் செயல்தவிர்க்கலாம்.",
        added_other:
          "{{count}} பரிவர்த்தனைகள் சேர்க்கப்பட்டன. மாற்ற வரலாற்றில் இவற்றைச் செயல்தவிர்க்கலாம்.",
        billsFailed_one: "{{count}} பில்லை இணைக்க முடியவில்லை.",
        billsFailed_other: "{{count}} பில்களை இணைக்க முடியவில்லை.",
        saveFailed: "பரிவர்த்தனைகளைச் சேர்க்க முடியவில்லை.",
      },
      button: "பில்லை ஸ்கேன் செய்",
      reading: "பில் படிக்கப்படுகிறது…",
      infoLabel: "ஸ்கேன் பற்றி",
      info: "இந்தச் சாதனத்திலேயே தேதி, மொத்தம், பெறுநரைப் படித்து பில்லை இணைக்கிறது. சேமிக்கும் முன் புலங்களைச் சரிபார்க்கவும்.",
      failed: "இந்தக் கோப்பைப் படிக்க முடியவில்லை.",
      alreadyAttached:
        "இந்த பில் ஏற்கனவே {{date}} அன்று {{vendor}} உடன் இணைக்கப்பட்டுள்ளது.",
      check: "சரிபார்க்கவும்: {{fields}}.",
      field: {
        date: "தேதி",
        amount: "தொகை",
        payee: "பெறுநர்",
      },
    },
  },
};
