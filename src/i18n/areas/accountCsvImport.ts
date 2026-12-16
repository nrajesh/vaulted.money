import type { AreaTranslations } from "./types";

/**
 * The column picker for Accounts > Import CSV.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const accountCsvImport: AreaTranslations = {
  en: {
    accountCsvImport: {
      title: "Import accounts",
      intro:
        "Choose the column in {{name}} that holds each detail. Columns were matched by name; change any that are wrong.",
      fields: {
        name: "Account name",
        currency: "Currency",
        startingBalance: "Starting balance",
        remarks: "Remarks",
        type: "Account type",
        group: "Group",
      },
      hints: {
        type: "Checking, Savings, Credit Card, Investment or Other. Other values are ignored.",
        group:
          "Used for the type when there is no type column, e.g. Savings or Investments. Otherwise the type is guessed from the account name.",
      },
      noColumn: "Not in this file",
      decimal: {
        label: "Amounts look like",
        auto: "Detect",
        detected: "Detect (found {{example}})",
      },
      preview: "Preview",
      needName: "Choose the column with the account name.",
      summary_one: "{{count}} account will be added.",
      summary_other: "{{count}} accounts will be added.",
      skipped_one: "{{count}} row has no name and will be skipped.",
      skipped_other: "{{count}} rows have no name and will be skipped.",
      more_one: "And {{count}} more.",
      more_other: "And {{count}} more.",
      cancel: "Cancel",
      import_one: "Import {{count}} account",
      import_other: "Import {{count}} accounts",
    },
  },
  es: {
    accountCsvImport: {
      title: "Importar cuentas",
      intro:
        "Elige la columna de {{name}} que contiene cada dato. Las columnas se emparejaron por nombre; cambia las que estén mal.",
      fields: {
        name: "Nombre de la cuenta",
        currency: "Moneda",
        startingBalance: "Saldo inicial",
        remarks: "Notas",
        type: "Tipo de cuenta",
        group: "Grupo",
      },
      hints: {
        type: "Checking, Savings, Credit Card, Investment u Other (en inglés). Los demás valores se ignoran.",
        group:
          "Se usa para el tipo si no hay columna de tipo, p. ej. Savings o Investments. Si no, el tipo se deduce del nombre de la cuenta.",
      },
      noColumn: "No está en este archivo",
      decimal: {
        label: "Los importes se ven así",
        auto: "Detectar",
        detected: "Detectar (encontrado {{example}})",
      },
      preview: "Vista previa",
      needName: "Elige la columna con el nombre de la cuenta.",
      summary_one: "Se añadirá {{count}} cuenta.",
      summary_other: "Se añadirán {{count}} cuentas.",
      skipped_one: "{{count}} fila no tiene nombre y se omitirá.",
      skipped_other: "{{count}} filas no tienen nombre y se omitirán.",
      more_one: "Y {{count}} más.",
      more_other: "Y {{count}} más.",
      cancel: "Cancelar",
      import_one: "Importar {{count}} cuenta",
      import_other: "Importar {{count}} cuentas",
    },
  },
  zh: {
    accountCsvImport: {
      title: "导入账户",
      intro:
        "为每项信息选择 {{name}} 中对应的列。列已按名称匹配；如有错误请更改。",
      fields: {
        name: "账户名称",
        currency: "货币",
        startingBalance: "期初余额",
        remarks: "备注",
        type: "账户类型",
        group: "分组",
      },
      hints: {
        type: "Checking、Savings、Credit Card、Investment 或 Other（英文）。其他值会被忽略。",
        group:
          "没有类型列时用于确定类型，例如 Savings 或 Investments。否则根据账户名称推测类型。",
      },
      noColumn: "此文件中没有",
      decimal: {
        label: "金额格式",
        auto: "自动检测",
        detected: "自动检测（检测到 {{example}}）",
      },
      preview: "预览",
      needName: "请选择包含账户名称的列。",
      summary_other: "将添加 {{count}} 个账户。",
      skipped_other: "{{count}} 行没有名称，将被跳过。",
      more_other: "还有 {{count}} 个。",
      cancel: "取消",
      import_other: "导入 {{count}} 个账户",
    },
  },
  nl: {
    accountCsvImport: {
      title: "Rekeningen importeren",
      intro:
        "Kies de kolom in {{name}} met elk gegeven. Kolommen zijn op naam gekoppeld; pas aan wat niet klopt.",
      fields: {
        name: "Rekeningnaam",
        currency: "Valuta",
        startingBalance: "Beginsaldo",
        remarks: "Opmerkingen",
        type: "Rekeningtype",
        group: "Groep",
      },
      hints: {
        type: "Checking, Savings, Credit Card, Investment of Other (in het Engels). Andere waarden worden genegeerd.",
        group:
          "Bepaalt het type als er geen typekolom is, bijv. Savings of Investments. Anders wordt het type uit de rekeningnaam afgeleid.",
      },
      noColumn: "Niet in dit bestand",
      decimal: {
        label: "Bedragen zien eruit als",
        auto: "Herkennen",
        detected: "Herkennen (gevonden: {{example}})",
      },
      preview: "Voorbeeld",
      needName: "Kies de kolom met de rekeningnaam.",
      summary_one: "{{count}} rekening wordt toegevoegd.",
      summary_other: "{{count}} rekeningen worden toegevoegd.",
      skipped_one: "{{count}} rij heeft geen naam en wordt overgeslagen.",
      skipped_other: "{{count}} rijen hebben geen naam en worden overgeslagen.",
      more_one: "En nog {{count}}.",
      more_other: "En nog {{count}}.",
      cancel: "Annuleren",
      import_one: "{{count}} rekening importeren",
      import_other: "{{count}} rekeningen importeren",
    },
  },
  ta: {
    accountCsvImport: {
      title: "கணக்குகளை இறக்குமதி செய்",
      intro:
        "ஒவ்வொரு விவரத்திற்கும் {{name}} இல் உள்ள நெடுவரிசையைத் தேர்ந்தெடுக்கவும். நெடுவரிசைகள் பெயரால் பொருத்தப்பட்டன; தவறானவற்றை மாற்றவும்.",
      fields: {
        name: "கணக்கின் பெயர்",
        currency: "நாணயம்",
        startingBalance: "தொடக்க இருப்பு",
        remarks: "குறிப்புகள்",
        type: "கணக்கு வகை",
        group: "குழு",
      },
      hints: {
        type: "Checking, Savings, Credit Card, Investment அல்லது Other (ஆங்கிலத்தில்). மற்ற மதிப்புகள் புறக்கணிக்கப்படும்.",
        group:
          "வகை நெடுவரிசை இல்லாதபோது வகைக்குப் பயன்படும், எ.கா. Savings அல்லது Investments. இல்லையெனில் கணக்கின் பெயரிலிருந்து வகை ஊகிக்கப்படும்.",
      },
      noColumn: "இந்தக் கோப்பில் இல்லை",
      decimal: {
        label: "தொகைகள் இப்படி இருக்கும்",
        auto: "கண்டறி",
        detected: "கண்டறி ({{example}} கண்டறியப்பட்டது)",
      },
      preview: "முன்னோட்டம்",
      needName: "கணக்கின் பெயர் உள்ள நெடுவரிசையைத் தேர்ந்தெடுக்கவும்.",
      summary_one: "{{count}} கணக்கு சேர்க்கப்படும்.",
      summary_other: "{{count}} கணக்குகள் சேர்க்கப்படும்.",
      skipped_one: "{{count}} வரிசைக்குப் பெயர் இல்லை, அது தவிர்க்கப்படும்.",
      skipped_other: "{{count}} வரிசைகளுக்குப் பெயர் இல்லை, அவை தவிர்க்கப்படும்.",
      more_one: "மேலும் {{count}}.",
      more_other: "மேலும் {{count}}.",
      cancel: "ரத்துசெய்",
      import_one: "{{count}} கணக்கை இறக்குமதி செய்",
      import_other: "{{count}} கணக்குகளை இறக்குமதி செய்",
    },
  },
};
