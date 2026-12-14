import type { AreaTranslations } from "./types";

/**
 * Bank statement import (PDF). Machine-written for es, zh, nl and ta: ask a
 * native speaker to review.
 */
export const statementImport: AreaTranslations = {
  en: {
    statementImport: {
      date: "Date",
      payee: "Payee",
      title: "Import bank statement",
      menuAbout: "Add the transactions in a statement PDF",
      infoLabel: "About statement import",
      info: "The PDF is read on this device and never sent anywhere. A password, if the PDF has one, is only used to open it and is not saved.",
      pickAbout: "Choose a statement PDF downloaded from your bank.",
      reviewAbout:
        "Check the rows, then add them. Rows already in the account start unticked.",
      choose: "Choose statement PDF",
      password: "This PDF is protected. Enter its password.",
      wrongPassword: "That password did not open the PDF.",
      passwordNote:
        "Banks often use part of your name and date of birth; their email says which.",
      open: "Open",
      reading: "Reading the statement…",
      account: "Account of this statement",
      summary_one: "{{count}} transaction found.",
      summary_other: "{{count}} transactions found.",
      duplicates_one:
        "{{count}} is already in this account and starts unticked.",
      duplicates_other:
        "{{count}} are already in this account and start unticked.",
      toCheck_one: "{{count}} marked Check needs a look.",
      toCheck_other: "{{count}} marked Check need a look.",
      include: "Add {{name}}",
      check: "Check",
      moneyIn: "In",
      moneyOut: "Out (−)",
      nothingFound:
        "No transactions were found in this PDF. Use Import CSV if your bank offers a CSV file.",
      noText:
        "This PDF is a scan with no text to read. Download the statement from your bank's website or app instead.",
      unreadable: "This PDF could not be read.",
      added_one: "Added {{count}} transaction. Undo it in Change history.",
      added_other: "Added {{count}} transactions. Undo them in Change history.",
      saveFailed: "The transactions could not be added.",
      add_one: "Add {{count}} transaction",
      add_other: "Add {{count}} transactions",
    },
  },
  es: {
    statementImport: {
      date: "Fecha",
      payee: "Beneficiario",
      title: "Importar extracto bancario",
      menuAbout: "Añade los movimientos de un extracto en PDF",
      infoLabel: "Acerca de importar extractos",
      info: "El PDF se lee en este dispositivo y nunca se envía. La contraseña, si el PDF tiene una, solo se usa para abrirlo y no se guarda.",
      pickAbout: "Elige un extracto en PDF descargado de tu banco.",
      reviewAbout:
        "Revisa las filas y añádelas. Las que ya están en la cuenta empiezan sin marcar.",
      choose: "Elegir extracto PDF",
      password: "Este PDF está protegido. Escribe su contraseña.",
      wrongPassword: "Esa contraseña no abrió el PDF.",
      passwordNote:
        "Los bancos suelen usar parte de tu nombre y tu fecha de nacimiento; su correo indica cuál.",
      open: "Abrir",
      reading: "Leyendo el extracto…",
      account: "Cuenta de este extracto",
      summary_one: "{{count}} movimiento encontrado.",
      summary_other: "{{count}} movimientos encontrados.",
      duplicates_one: "{{count}} ya está en esta cuenta y empieza sin marcar.",
      duplicates_other:
        "{{count}} ya están en esta cuenta y empiezan sin marcar.",
      toCheck_one: "{{count}} marcado Revisar necesita atención.",
      toCheck_other: "{{count}} marcados Revisar necesitan atención.",
      include: "Añadir {{name}}",
      check: "Revisar",
      moneyIn: "Entrada",
      moneyOut: "Salida (−)",
      nothingFound:
        "No se encontraron movimientos en este PDF. Usa Importar CSV si tu banco ofrece un archivo CSV.",
      noText:
        "Este PDF es un escaneo sin texto que leer. Descarga el extracto desde la web o la app de tu banco.",
      unreadable: "No se pudo leer este PDF.",
      added_one:
        "Se añadió {{count}} movimiento. Deshazlo en Historial de cambios.",
      added_other:
        "Se añadieron {{count}} movimientos. Deshazlos en Historial de cambios.",
      saveFailed: "No se pudieron añadir los movimientos.",
      add_one: "Añadir {{count}} movimiento",
      add_other: "Añadir {{count}} movimientos",
    },
  },
  nl: {
    statementImport: {
      date: "Datum",
      payee: "Begunstigde",
      title: "Bankafschrift importeren",
      menuAbout: "Voeg de transacties uit een afschrift (pdf) toe",
      infoLabel: "Over afschriften importeren",
      info: "De pdf wordt op dit apparaat gelezen en nergens heen gestuurd. Een wachtwoord, als de pdf er een heeft, wordt alleen gebruikt om hem te openen en niet bewaard.",
      pickAbout: "Kies een afschrift (pdf) dat je bij je bank hebt gedownload.",
      reviewAbout:
        "Controleer de rijen en voeg ze toe. Rijen die al in de rekening staan, zijn niet aangevinkt.",
      choose: "Afschrift (pdf) kiezen",
      password: "Deze pdf is beveiligd. Vul het wachtwoord in.",
      wrongPassword: "Met dat wachtwoord ging de pdf niet open.",
      passwordNote:
        "Banken gebruiken vaak een deel van je naam en geboortedatum; hun e-mail zegt welk deel.",
      open: "Openen",
      reading: "Afschrift lezen…",
      account: "Rekening van dit afschrift",
      summary_one: "{{count}} transactie gevonden.",
      summary_other: "{{count}} transacties gevonden.",
      duplicates_one:
        "{{count}} staat al in deze rekening en is niet aangevinkt.",
      duplicates_other:
        "{{count}} staan al in deze rekening en zijn niet aangevinkt.",
      toCheck_one: "{{count}} met Controleren vraagt om een blik.",
      toCheck_other: "{{count}} met Controleren vragen om een blik.",
      include: "{{name}} toevoegen",
      check: "Controleren",
      moneyIn: "Bij",
      moneyOut: "Af (−)",
      nothingFound:
        "Er zijn geen transacties in deze pdf gevonden. Gebruik CSV importeren als je bank een CSV-bestand aanbiedt.",
      noText:
        "Deze pdf is een scan zonder tekst. Download het afschrift via de website of app van je bank.",
      unreadable: "Deze pdf kon niet worden gelezen.",
      added_one:
        "{{count}} transactie toegevoegd. Maak dit ongedaan in Wijzigingsgeschiedenis.",
      added_other:
        "{{count}} transacties toegevoegd. Maak dit ongedaan in Wijzigingsgeschiedenis.",
      saveFailed: "De transacties konden niet worden toegevoegd.",
      add_one: "{{count}} transactie toevoegen",
      add_other: "{{count}} transacties toevoegen",
    },
  },
  zh: {
    statementImport: {
      date: "日期",
      payee: "收款方",
      title: "导入银行对账单",
      menuAbout: "添加 PDF 对账单中的交易",
      infoLabel: "关于导入对账单",
      info: "PDF 只在本设备上读取，不会发送到任何地方。如果 PDF 有密码，密码只用于打开它，不会保存。",
      pickAbout: "选择从银行下载的 PDF 对账单。",
      reviewAbout: "检查各行后再添加。账户中已有的行默认不勾选。",
      choose: "选择 PDF 对账单",
      password: "此 PDF 受保护，请输入密码。",
      wrongPassword: "该密码无法打开此 PDF。",
      passwordNote: "银行通常使用姓名和出生日期的一部分，具体见银行邮件。",
      open: "打开",
      reading: "正在读取对账单…",
      account: "此对账单的账户",
      summary_other: "找到 {{count}} 笔交易。",
      duplicates_other: "{{count}} 笔已在此账户中，默认不勾选。",
      toCheck_other: "{{count}} 笔标记为“请检查”。",
      include: "添加 {{name}}",
      check: "请检查",
      moneyIn: "收入",
      moneyOut: "支出 (−)",
      nothingFound:
        "此 PDF 中未找到交易。如果银行提供 CSV 文件，请使用“导入 CSV”。",
      noText:
        "此 PDF 是扫描件，没有可读取的文字。请从银行网站或应用下载对账单。",
      unreadable: "无法读取此 PDF。",
      added_other: "已添加 {{count}} 笔交易。可在更改历史中撤销。",
      saveFailed: "无法添加这些交易。",
      add_other: "添加 {{count}} 笔交易",
    },
  },
  ta: {
    statementImport: {
      date: "தேதி",
      payee: "பெறுநர்",
      title: "வங்கி அறிக்கையை இறக்குமதி செய்",
      menuAbout: "PDF அறிக்கையில் உள்ள பரிவர்த்தனைகளைச் சேர்",
      infoLabel: "அறிக்கை இறக்குமதி பற்றி",
      info: "PDF இந்தச் சாதனத்திலேயே படிக்கப்படும், எங்கும் அனுப்பப்படாது. PDF-க்குக் கடவுச்சொல் இருந்தால், அது திறக்க மட்டுமே பயன்படும், சேமிக்கப்படாது.",
      pickAbout: "உங்கள் வங்கியிலிருந்து பதிவிறக்கிய PDF அறிக்கையைத் தேர்ந்தெடுக்கவும்.",
      reviewAbout:
        "வரிசைகளைச் சரிபார்த்துச் சேர்க்கவும். கணக்கில் ஏற்கனவே உள்ளவை தேர்வு செய்யப்படாமல் இருக்கும்.",
      choose: "PDF அறிக்கையைத் தேர்ந்தெடு",
      password: "இந்த PDF பாதுகாக்கப்பட்டது. அதன் கடவுச்சொல்லை உள்ளிடவும்.",
      wrongPassword: "அந்தக் கடவுச்சொல்லால் PDF திறக்கவில்லை.",
      passwordNote:
        "வங்கிகள் பெரும்பாலும் உங்கள் பெயர் மற்றும் பிறந்த தேதியின் ஒரு பகுதியைப் பயன்படுத்தும்; அவர்களின் மின்னஞ்சலில் விவரம் இருக்கும்.",
      open: "திற",
      reading: "அறிக்கையைப் படிக்கிறது…",
      account: "இந்த அறிக்கையின் கணக்கு",
      summary_one: "{{count}} பரிவர்த்தனை கண்டறியப்பட்டது.",
      summary_other: "{{count}} பரிவர்த்தனைகள் கண்டறியப்பட்டன.",
      duplicates_one: "{{count}} ஏற்கனவே இந்தக் கணக்கில் உள்ளது, தேர்வு செய்யப்படவில்லை.",
      duplicates_other:
        "{{count}} ஏற்கனவே இந்தக் கணக்கில் உள்ளன, தேர்வு செய்யப்படவில்லை.",
      toCheck_one: "சரிபார் எனக் குறிக்கப்பட்ட {{count}} வரிசையைப் பார்க்கவும்.",
      toCheck_other: "சரிபார் எனக் குறிக்கப்பட்ட {{count}} வரிசைகளைப் பார்க்கவும்.",
      include: "{{name}} சேர்",
      check: "சரிபார்",
      moneyIn: "வரவு",
      moneyOut: "செலவு (−)",
      nothingFound:
        "இந்த PDF-இல் பரிவர்த்தனைகள் இல்லை. உங்கள் வங்கி CSV கோப்பு தந்தால் CSV இறக்குமதியைப் பயன்படுத்தவும்.",
      noText:
        "இந்த PDF படிக்க உரை இல்லாத ஸ்கேன். உங்கள் வங்கியின் இணையதளம் அல்லது செயலியிலிருந்து அறிக்கையைப் பதிவிறக்கவும்.",
      unreadable: "இந்த PDF-ஐப் படிக்க முடியவில்லை.",
      added_one:
        "{{count}} பரிவர்த்தனை சேர்க்கப்பட்டது. மாற்ற வரலாற்றில் இதைச் செயல்தவிர்க்கலாம்.",
      added_other:
        "{{count}} பரிவர்த்தனைகள் சேர்க்கப்பட்டன. மாற்ற வரலாற்றில் இவற்றைச் செயல்தவிர்க்கலாம்.",
      saveFailed: "பரிவர்த்தனைகளைச் சேர்க்க முடியவில்லை.",
      add_one: "{{count}} பரிவர்த்தனையைச் சேர்",
      add_other: "{{count}} பரிவர்த்தனைகளைச் சேர்",
    },
  },
};
