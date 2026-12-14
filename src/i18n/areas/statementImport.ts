import type { AreaTranslations } from "./types";

/**
 * Bank statement import (PDF). Machine-written for es, zh, nl and ta: ask a
 * native speaker to review.
 */
export const statementImport: AreaTranslations = {
  en: {
    statementImport: {
      tooLong:
        "This statement has {{pages}} pages; at most {{max}} can be read. Download a shorter period.",
      date: "Date",
      payee: "Payee",
      title: "Import bank statement",
      menuAbout: "Add the transactions in a statement PDF",
      infoLabel: "About statement import",
      info: "The PDF is read on this device and never sent anywhere. A password, if the PDF has one, is only used to open it and is not saved.",
      pickAbout: "Choose a statement PDF downloaded from your bank.",
      reviewAbout:
        "Check the rows, then add them. Rows already in the account start unticked; rows in red need a look.",
      choose: "Choose statement PDF",
      password: "This PDF is protected. Enter its password.",
      wrongPassword: "That password did not open the PDF.",
      passwordNote:
        "Banks often use part of your name and date of birth; their email says which.",
      open: "Open",
      reading: "Reading the statement…",
      account: "Account of this statement",
      categoryAll: "Category for all rows",
      rowCategory: "Category",
      searchAccounts: "Pick or type a new account",
      searchCategories: "Pick or type a new category",
      noMatch: "No match. Keep typing to add it.",
      suggest: "Suggest categories with AI",
      nothingToSuggest: "Every ticked row already has a category.",
      suggested_one:
        "The AI suggested a category for {{count}} payee. Check it before adding.",
      suggested_other:
        "The AI suggested categories for {{count}} payees. Check them before adding.",
      suggesting: "Suggesting categories: {{done}} of {{total}} payees",
      suggestingNote:
        "Categories fill in as each batch is answered. Stop keeps them.",
      stop: "Stop",
      toCheckRed_one: "{{count}} row needs a look. It is marked in red.",
      toCheckRed_other: "{{count}} rows need a look. They are marked in red.",
      goToCheck: "Go to first",
      selectAll: "Select all ({{count}} of {{total}} ticked)",
      onlyToCheck: "Only rows that need a look",
      suggestTicked: "Suggest categories for ticked rows",
      rowSubCategory: "Sub-category",
      newPayee: "new payee",
      incomplete:
        "Some ticked rows have no payee, date or amount. Fix or untick the rows in red to add.",
      why: {
        noDate: "No date",
        amount: "No amount",
        sign: "In or out is unclear",
        date: "Day and month may be swapped",
        payee: "No payee found",
      },
      suggestFailed: "The AI could not suggest categories.",
      fromAi: "AI",
      fromHistory: "as before",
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
      tooLong:
        "Este extracto tiene {{pages}} páginas; se pueden leer como máximo {{max}}. Descarga un periodo más corto.",
      date: "Fecha",
      payee: "Beneficiario",
      title: "Importar extracto bancario",
      menuAbout: "Añade los movimientos de un extracto en PDF",
      infoLabel: "Acerca de importar extractos",
      info: "El PDF se lee en este dispositivo y nunca se envía. La contraseña, si el PDF tiene una, solo se usa para abrirlo y no se guarda.",
      pickAbout: "Elige un extracto en PDF descargado de tu banco.",
      reviewAbout:
        "Revisa las filas y añádelas. Las filas que ya están en la cuenta empiezan sin marcar; las filas en rojo necesitan revisión.",
      choose: "Elegir extracto PDF",
      password: "Este PDF está protegido. Escribe su contraseña.",
      wrongPassword: "Esa contraseña no abrió el PDF.",
      passwordNote:
        "Los bancos suelen usar parte de tu nombre y tu fecha de nacimiento; su correo indica cuál.",
      open: "Abrir",
      reading: "Leyendo el extracto…",
      account: "Cuenta de este extracto",
      categoryAll: "Categoría para todas las filas",
      rowCategory: "Categoría",
      searchAccounts: "Elige o escribe una cuenta nueva",
      searchCategories: "Elige o escribe una categoría nueva",
      noMatch: "Sin coincidencias. Sigue escribiendo para añadirla.",
      suggest: "Sugerir categorías con IA",
      nothingToSuggest: "Todas las filas marcadas ya tienen categoría.",
      suggested_one:
        "La IA sugirió una categoría para {{count}} beneficiario. Revísala antes de añadir.",
      suggested_other:
        "La IA sugirió categorías para {{count}} beneficiarios. Revísalas antes de añadir.",
      suggesting: "Sugiriendo categorías: {{done}} de {{total}} beneficiarios",
      suggestingNote:
        "Las categorías se rellenan con cada lote. Detener las conserva.",
      stop: "Detener",
      toCheckRed_one: "{{count}} fila necesita revisión. Está marcada en rojo.",
      toCheckRed_other:
        "{{count}} filas necesitan revisión. Están marcadas en rojo.",
      goToCheck: "Ir a la primera",
      selectAll: "Seleccionar todo ({{count}} de {{total}} marcadas)",
      onlyToCheck: "Solo filas por revisar",
      suggestTicked: "Sugerir categorías para las filas marcadas",
      rowSubCategory: "Subcategoría",
      newPayee: "beneficiario nuevo",
      incomplete:
        "Algunas filas marcadas no tienen beneficiario, fecha o importe. Corrige o desmarca las filas en rojo para añadir.",
      why: {
        noDate: "Sin fecha",
        amount: "Sin importe",
        sign: "No está claro si entra o sale",
        date: "Día y mes pueden estar invertidos",
        payee: "No se encontró beneficiario",
      },
      suggestFailed: "La IA no pudo sugerir categorías.",
      fromAi: "IA",
      fromHistory: "como antes",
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
      tooLong:
        "Dit afschrift heeft {{pages}} pagina's; er kunnen er hooguit {{max}} worden gelezen. Download een kortere periode.",
      date: "Datum",
      payee: "Begunstigde",
      title: "Bankafschrift importeren",
      menuAbout: "Voeg de transacties uit een afschrift (pdf) toe",
      infoLabel: "Over afschriften importeren",
      info: "De pdf wordt op dit apparaat gelezen en nergens heen gestuurd. Een wachtwoord, als de pdf er een heeft, wordt alleen gebruikt om hem te openen en niet bewaard.",
      pickAbout: "Kies een afschrift (pdf) dat je bij je bank hebt gedownload.",
      reviewAbout:
        "Controleer de regels en voeg ze toe. Regels die al in de rekening staan, zijn niet aangevinkt; rode regels moeten nagekeken worden.",
      choose: "Afschrift (pdf) kiezen",
      password: "Deze pdf is beveiligd. Vul het wachtwoord in.",
      wrongPassword: "Met dat wachtwoord ging de pdf niet open.",
      passwordNote:
        "Banken gebruiken vaak een deel van je naam en geboortedatum; hun e-mail zegt welk deel.",
      open: "Openen",
      reading: "Afschrift lezen…",
      account: "Rekening van dit afschrift",
      categoryAll: "Categorie voor alle regels",
      rowCategory: "Categorie",
      searchAccounts: "Kies of typ een nieuwe rekening",
      searchCategories: "Kies of typ een nieuwe categorie",
      noMatch: "Geen overeenkomst. Typ verder om hem toe te voegen.",
      suggest: "Categorieën voorstellen met AI",
      nothingToSuggest: "Elke aangevinkte regel heeft al een categorie.",
      suggested_one:
        "De AI stelde een categorie voor bij {{count}} begunstigde. Controleer die voor het toevoegen.",
      suggested_other:
        "De AI stelde categorieën voor bij {{count}} begunstigden. Controleer ze voor het toevoegen.",
      suggesting:
        "Categorieën voorstellen: {{done}} van {{total}} begunstigden",
      suggestingNote:
        "Categorieën verschijnen per beantwoorde groep. Stoppen houdt ze.",
      stop: "Stoppen",
      toCheckRed_one:
        "{{count}} regel moet nagekeken worden. Hij is rood gemarkeerd.",
      toCheckRed_other:
        "{{count}} regels moeten nagekeken worden. Ze zijn rood gemarkeerd.",
      goToCheck: "Naar de eerste",
      selectAll: "Alles selecteren ({{count}} van {{total}} aangevinkt)",
      onlyToCheck: "Alleen regels om na te kijken",
      suggestTicked: "Categorieën voorstellen voor aangevinkte regels",
      rowSubCategory: "Subcategorie",
      newPayee: "nieuwe begunstigde",
      incomplete:
        "Sommige aangevinkte regels hebben geen begunstigde, datum of bedrag. Herstel of vink de rode regels uit om toe te voegen.",
      why: {
        noDate: "Geen datum",
        amount: "Geen bedrag",
        sign: "Bij of af is onduidelijk",
        date: "Dag en maand zijn mogelijk omgewisseld",
        payee: "Geen begunstigde gevonden",
      },
      suggestFailed: "De AI kon geen categorieën voorstellen.",
      fromAi: "AI",
      fromHistory: "zoals eerder",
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
      tooLong:
        "此对账单有 {{pages}} 页，最多只能读取 {{max}} 页。请下载较短的时间段。",
      date: "日期",
      payee: "收款方",
      title: "导入银行对账单",
      menuAbout: "添加 PDF 对账单中的交易",
      infoLabel: "关于导入对账单",
      info: "PDF 只在本设备上读取，不会发送到任何地方。如果 PDF 有密码，密码只用于打开它，不会保存。",
      pickAbout: "选择从银行下载的 PDF 对账单。",
      reviewAbout:
        "检查各行后再添加。账户中已有的行默认不勾选；红色的行需要检查。",
      choose: "选择 PDF 对账单",
      password: "此 PDF 受保护，请输入密码。",
      wrongPassword: "该密码无法打开此 PDF。",
      passwordNote: "银行通常使用姓名和出生日期的一部分，具体见银行邮件。",
      open: "打开",
      reading: "正在读取对账单…",
      account: "此对账单的账户",
      categoryAll: "所有行的类别",
      rowCategory: "类别",
      searchAccounts: "选择或输入新账户",
      searchCategories: "选择或输入新类别",
      noMatch: "没有匹配项。继续输入即可添加。",
      suggest: "用 AI 建议类别",
      nothingToSuggest: "所有已勾选的行都已有类别。",
      suggested_one: "AI 为 {{count}} 个收款人建议了类别。添加前请检查。",
      suggested_other: "AI 为 {{count}} 个收款人建议了类别。添加前请检查。",
      suggesting: "正在建议类别：{{total}} 个收款方中的 {{done}} 个",
      suggestingNote: "每批回答后类别会立即填入。停止会保留已填入的类别。",
      stop: "停止",
      toCheckRed_one: "{{count}} 行需要检查，已用红色标出。",
      toCheckRed_other: "{{count}} 行需要检查，已用红色标出。",
      goToCheck: "转到第一行",
      selectAll: "全选（已勾选 {{count}}/{{total}}）",
      onlyToCheck: "只显示需要检查的行",
      suggestTicked: "为已勾选的行建议类别",
      rowSubCategory: "子类别",
      newPayee: "新收款方",
      incomplete:
        "部分已勾选的行缺少收款方、日期或金额。请修正或取消勾选红色行后再添加。",
      why: {
        noDate: "无日期",
        amount: "无金额",
        sign: "收入或支出不明确",
        date: "日和月可能颠倒",
        payee: "未找到收款方",
      },
      suggestFailed: "AI 无法建议类别。",
      fromAi: "AI",
      fromHistory: "同以前",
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
      tooLong:
        "இந்த அறிக்கையில் {{pages}} பக்கங்கள் உள்ளன; அதிகபட்சம் {{max}} பக்கங்களை மட்டுமே படிக்க முடியும். குறுகிய காலத்துக்கான அறிக்கையைப் பதிவிறக்கவும்.",
      date: "தேதி",
      payee: "பெறுநர்",
      title: "வங்கி அறிக்கையை இறக்குமதி செய்",
      menuAbout: "PDF அறிக்கையில் உள்ள பரிவர்த்தனைகளைச் சேர்",
      infoLabel: "அறிக்கை இறக்குமதி பற்றி",
      info: "PDF இந்தச் சாதனத்திலேயே படிக்கப்படும், எங்கும் அனுப்பப்படாது. PDF-க்குக் கடவுச்சொல் இருந்தால், அது திறக்க மட்டுமே பயன்படும், சேமிக்கப்படாது.",
      pickAbout: "உங்கள் வங்கியிலிருந்து பதிவிறக்கிய PDF அறிக்கையைத் தேர்ந்தெடுக்கவும்.",
      reviewAbout:
        "வரிசைகளைச் சரிபார்த்து, பிறகு சேர்க்கவும். கணக்கில் ஏற்கனவே உள்ள வரிசைகள் தேர்வு செய்யப்படாமல் தொடங்கும்; சிவப்பு வரிசைகளைச் சரிபார்க்க வேண்டும்.",
      choose: "PDF அறிக்கையைத் தேர்ந்தெடு",
      password: "இந்த PDF பாதுகாக்கப்பட்டது. அதன் கடவுச்சொல்லை உள்ளிடவும்.",
      wrongPassword: "அந்தக் கடவுச்சொல்லால் PDF திறக்கவில்லை.",
      passwordNote:
        "வங்கிகள் பெரும்பாலும் உங்கள் பெயர் மற்றும் பிறந்த தேதியின் ஒரு பகுதியைப் பயன்படுத்தும்; அவர்களின் மின்னஞ்சலில் விவரம் இருக்கும்.",
      open: "திற",
      reading: "அறிக்கையைப் படிக்கிறது…",
      account: "இந்த அறிக்கையின் கணக்கு",
      categoryAll: "எல்லா வரிசைகளுக்குமான வகை",
      rowCategory: "வகை",
      searchAccounts: "கணக்கைத் தேர்ந்தெடுக்கவும் அல்லது புதியதைத் தட்டச்சு செய்யவும்",
      searchCategories: "வகையைத் தேர்ந்தெடுக்கவும் அல்லது புதியதைத் தட்டச்சு செய்யவும்",
      noMatch: "பொருத்தம் இல்லை. சேர்க்கத் தொடர்ந்து தட்டச்சு செய்யவும்.",
      suggest: "AI மூலம் வகைகளைப் பரிந்துரைக்கவும்",
      nothingToSuggest: "தேர்ந்த ஒவ்வொரு வரிசைக்கும் ஏற்கனவே வகை உள்ளது.",
      suggested_one:
        "{{count}} பெறுநருக்கு AI ஒரு வகையைப் பரிந்துரைத்தது. சேர்க்கும் முன் சரிபார்க்கவும்.",
      suggested_other:
        "{{count}} பெறுநர்களுக்கு AI வகைகளைப் பரிந்துரைத்தது. சேர்க்கும் முன் சரிபார்க்கவும்.",
      suggesting: "வகைகள் பரிந்துரைக்கப்படுகின்றன: {{total}} இல் {{done}} பெறுநர்கள்",
      suggestingNote:
        "ஒவ்வொரு தொகுதிக்கும் பதில் வந்ததும் வகைகள் நிரப்பப்படும். நிறுத்தினாலும் அவை இருக்கும்.",
      stop: "நிறுத்து",
      toCheckRed_one:
        "{{count}} வரிசையைச் சரிபார்க்க வேண்டும். அது சிவப்பில் குறிக்கப்பட்டுள்ளது.",
      toCheckRed_other:
        "{{count}} வரிசைகளைச் சரிபார்க்க வேண்டும். அவை சிவப்பில் குறிக்கப்பட்டுள்ளன.",
      goToCheck: "முதலாவதுக்குச் செல்",
      selectAll: "அனைத்தையும் தேர்வுசெய் ({{total}} இல் {{count}})",
      onlyToCheck: "சரிபார்க்க வேண்டிய வரிசைகள் மட்டும்",
      suggestTicked: "தேர்ந்த வரிசைகளுக்கு வகைகளைப் பரிந்துரை",
      rowSubCategory: "துணை வகை",
      newPayee: "புதிய பெறுநர்",
      incomplete:
        "தேர்ந்த சில வரிசைகளில் பெறுநர், தேதி அல்லது தொகை இல்லை. சேர்க்க, சிவப்பு வரிசைகளைச் சரிசெய்யவும் அல்லது தேர்வை நீக்கவும்.",
      why: {
        noDate: "தேதி இல்லை",
        amount: "தொகை இல்லை",
        sign: "வரவா செலவா என்பது தெளிவில்லை",
        date: "நாளும் மாதமும் மாறியிருக்கலாம்",
        payee: "பெறுநர் கிடைக்கவில்லை",
      },
      suggestFailed: "AI ஆல் வகைகளைப் பரிந்துரைக்க முடியவில்லை.",
      fromAi: "AI",
      fromHistory: "முன்பு போல",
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
