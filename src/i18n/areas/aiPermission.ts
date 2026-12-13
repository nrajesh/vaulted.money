import type { AreaTranslations } from "./types";

/**
 * The permission screen shown before anything is sent to an AI provider, the
 * status line beside each provider, and the note at the top of the provider
 * list (App Review 5.1.1(i) and 5.1.2(i)). Kept short on
 * purpose: long text gets skipped.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const aiPermission: AreaTranslations = {
  en: {
    aiPermission: {
      title: "Send data to {{destination}}?",
      who: "{{destination}} is a third party, not Vaulted Money. We never see this data.",
      whoCustom:
        "{{destination}} is an address you entered. Whoever runs it gets this data.",
      whatHeading: "Sent:",
      sendNames:
        "Payee, category and sub-category names, for category suggestions.",
      sendKey: "Your API key and a test message, when you test or load models.",
      never: "Never sent: amounts, dates, accounts, notes.",
      bills_one:
        "This time: the text read from 1 bill, with everything on it: amounts, dates, names and any account numbers. The file itself is not sent.",
      bills_other:
        "This time: the text read from {{count}} bills, with everything on them: amounts, dates, names and any account numbers. The files themselves are not sent.",
      policy:
        "{{destination}} uses it under its own terms. We don’t control that. Withdraw any time in AI & agents.",
      deny: "Don’t allow",
      allow: "Allow",
      statusAllowed: "Allowed for {{destination}}.",
      statusAsk:
        "Using this provider sends payee, category and sub-category names to {{destination}}. You’ll be asked to allow it first.",
      withdraw: "Withdraw permission",
      declined: "Nothing was sent.",
      hubBody:
        "Auto-categorize sends payee, category and sub-category names to the AI provider you choose, and only after you allow it.",
      hubPolicy: "Privacy policy",
    },
  },
  es: {
    aiPermission: {
      title: "¿Enviar datos a {{destination}}?",
      who: "{{destination}} es un tercero, no Vaulted Money. Nunca vemos estos datos.",
      whoCustom:
        "{{destination}} es una dirección que introdujiste. Quien la gestione recibe estos datos.",
      whatHeading: "Se envía:",
      sendNames:
        "Nombres de beneficiarios, categorías y subcategorías, para sugerir categorías.",
      sendKey:
        "Tu clave de API y un mensaje de prueba, al probar o cargar modelos.",
      never: "Nunca se envía: importes, fechas, cuentas ni notas.",
      bills_one:
        "Esta vez: el texto leído de 1 factura, con todo lo que contiene: importes, fechas, nombres y números de cuenta. El archivo no se envía.",
      bills_other:
        "Esta vez: el texto leído de {{count}} facturas, con todo lo que contienen: importes, fechas, nombres y números de cuenta. Los archivos no se envían.",
      policy:
        "{{destination}} lo usa según sus propios términos. No lo controlamos. Puedes retirarlo cuando quieras en IA y agentes.",
      deny: "No permitir",
      allow: "Permitir",
      statusAllowed: "Permitido para {{destination}}.",
      statusAsk:
        "Usar este proveedor envía nombres de beneficiarios, categorías y subcategorías a {{destination}}. Se te pedirá permiso antes.",
      withdraw: "Retirar permiso",
      declined: "No se envió nada.",
      hubBody:
        "La categorización automática envía nombres de beneficiarios, categorías y subcategorías al proveedor de IA que elijas, y solo después de que lo permitas.",
      hubPolicy: "Política de privacidad",
    },
  },
  zh: {
    aiPermission: {
      title: "向 {{destination}} 发送数据？",
      who: "{{destination}} 是第三方，不是 Vaulted Money。我们看不到这些数据。",
      whoCustom: "{{destination}} 是你输入的地址。运行它的一方会收到这些数据。",
      whatHeading: "发送内容：",
      sendNames: "收款方、类别和子类别名称，用于类别建议。",
      sendKey: "测试或加载模型时：你的 API 密钥和一条测试消息。",
      never: "绝不发送：金额、日期、账户、备注。",
      bills_other:
        "本次：从 {{count}} 张票据读出的全部文字，包括金额、日期、名称和账号。文件本身不会发送。",
      policy:
        "{{destination}} 按其自己的条款使用这些数据，我们无法控制。你可随时在“AI 与智能体”中撤回。",
      deny: "不允许",
      allow: "允许",
      statusAllowed: "已允许 {{destination}}。",
      statusAsk:
        "使用此提供商会将收款方、类别和子类别名称发送给 {{destination}}。发送前会先征求你的许可。",
      withdraw: "撤回许可",
      declined: "未发送任何内容。",
      hubBody:
        "自动分类会把收款方、类别和子类别名称发送给你选择的 AI 提供商，且仅在你允许之后。",
      hubPolicy: "隐私政策",
    },
  },
  nl: {
    aiPermission: {
      title: "Gegevens sturen naar {{destination}}?",
      who: "{{destination}} is een derde partij, niet Vaulted Money. Wij zien deze gegevens nooit.",
      whoCustom:
        "{{destination}} is een adres dat je zelf hebt ingevoerd. Wie dat beheert, krijgt deze gegevens.",
      whatHeading: "Verstuurd:",
      sendNames:
        "Namen van begunstigden, categorieën en subcategorieën, voor categoriesuggesties.",
      sendKey:
        "Je API-sleutel en een testbericht, bij testen of modellen laden.",
      never: "Nooit verstuurd: bedragen, datums, rekeningen, notities.",
      bills_one:
        "Deze keer: de tekst van 1 bon, met alles erop: bedragen, datums, namen en eventuele rekeningnummers. Het bestand zelf wordt niet verstuurd.",
      bills_other:
        "Deze keer: de tekst van {{count}} bonnen, met alles erop: bedragen, datums, namen en eventuele rekeningnummers. De bestanden zelf worden niet verstuurd.",
      policy:
        "{{destination}} gebruikt ze volgens eigen voorwaarden. Dat beheren wij niet. Je kunt het altijd intrekken bij AI en agents.",
      deny: "Niet toestaan",
      allow: "Toestaan",
      statusAllowed: "Toegestaan voor {{destination}}.",
      statusAsk:
        "Met deze provider worden namen van begunstigden, categorieën en subcategorieën naar {{destination}} gestuurd. Je wordt eerst om toestemming gevraagd.",
      withdraw: "Toestemming intrekken",
      declined: "Er is niets verstuurd.",
      hubBody:
        "Automatisch categoriseren stuurt namen van begunstigden, categorieën en subcategorieën naar de AI-provider die je kiest, en pas nadat je het toestaat.",
      hubPolicy: "Privacybeleid",
    },
  },
  ta: {
    aiPermission: {
      title: "{{destination}} க்கு தரவை அனுப்பவா?",
      who: "{{destination}} மூன்றாம் தரப்பு, Vaulted Money அல்ல. இந்தத் தரவை நாங்கள் பார்ப்பதில்லை.",
      whoCustom:
        "{{destination}} நீங்கள் உள்ளிட்ட முகவரி. அதை இயக்குபவர் இந்தத் தரவைப் பெறுவார்.",
      whatHeading: "அனுப்பப்படுவது:",
      sendNames: "பெறுநர், வகை, துணை வகை பெயர்கள் — வகை பரிந்துரைகளுக்காக.",
      sendKey:
        "சோதிக்கும்போது அல்லது மாதிரிகளை ஏற்றும்போது: உங்கள் API விசை, ஒரு சோதனைச் செய்தி.",
      never: "ஒருபோதும் அனுப்பப்படாதவை: தொகைகள், தேதிகள், கணக்குகள், குறிப்புகள்.",
      bills_one:
        "இந்த முறை: 1 ரசீதிலிருந்து படித்த உரை, அதிலுள்ள அனைத்தும்: தொகைகள், தேதிகள், பெயர்கள், கணக்கு எண்கள். கோப்பு அனுப்பப்படாது.",
      bills_other:
        "இந்த முறை: {{count}} ரசீதுகளிலிருந்து படித்த உரை, அதிலுள்ள அனைத்தும்: தொகைகள், தேதிகள், பெயர்கள், கணக்கு எண்கள். கோப்புகள் அனுப்பப்படாது.",
      policy:
        "{{destination}} இதைத் தன் சொந்த விதிகளின்படி பயன்படுத்தும். அதை நாங்கள் கட்டுப்படுத்த முடியாது. AI மற்றும் முகவர்கள் பகுதியில் எப்போதும் திரும்பப் பெறலாம்.",
      deny: "அனுமதிக்க வேண்டாம்",
      allow: "அனுமதி",
      statusAllowed: "{{destination}} க்கு அனுமதிக்கப்பட்டது.",
      statusAsk:
        "இந்த வழங்குநரைப் பயன்படுத்தினால் பெறுநர், வகை, துணை வகை பெயர்கள் {{destination}} க்கு அனுப்பப்படும். அதற்கு முன் உங்கள் அனுமதி கேட்கப்படும்.",
      withdraw: "அனுமதியைத் திரும்பப் பெறு",
      declined: "எதுவும் அனுப்பப்படவில்லை.",
      hubBody:
        "தானியங்கு வகைப்படுத்தல் நீங்கள் தேர்ந்தெடுக்கும் AI வழங்குநருக்கு பெறுநர், வகை, துணை வகை பெயர்களை அனுப்பும்; நீங்கள் அனுமதித்த பிறகே.",
      hubPolicy: "தனியுரிமைக் கொள்கை",
    },
  },
};
