import type { AreaTranslations } from "./types";

/**
 * The permission screen shown before anything is sent to an AI provider, the
 * "Data sharing" notice beside each provider, and the explanation at the top
 * of the provider list (App Review 5.1.1(i) and 5.1.2(i)). Kept short on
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
      policy:
        "{{destination}} uses it under its own terms. We don't control that. Withdraw any time in AI & agents.",
      deny: "Don't allow",
      allow: "Allow",
      noticeLabel: "Data sharing",
      noticeTitle: "Data sharing",
      noticeBody:
        "If allowed, it gets payee and category names and your API key. Never amounts, dates, accounts or notes.",
      statusAllowed: "Allowed for {{destination}}.",
      statusNotAllowed: "Not allowed. Nothing is sent to {{destination}}.",
      withdraw: "Withdraw permission",
      review: "Review and allow",
      declined: "Nothing was sent.",
      hubTitle: "What is shared",
      hubBody:
        "Nothing is sent until you allow it for a provider. Withdraw it on each card.",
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
      policy:
        "{{destination}} lo usa según sus propios términos. No lo controlamos. Puedes retirarlo cuando quieras en IA y agentes.",
      deny: "No permitir",
      allow: "Permitir",
      noticeLabel: "Uso compartido de datos",
      noticeTitle: "Uso compartido de datos",
      noticeBody:
        "Si lo permites, recibe nombres de beneficiarios y categorías y tu clave de API. Nunca importes, fechas, cuentas ni notas.",
      statusAllowed: "Permitido para {{destination}}.",
      statusNotAllowed: "No permitido. No se envía nada a {{destination}}.",
      withdraw: "Retirar permiso",
      review: "Revisar y permitir",
      declined: "No se envió nada.",
      hubTitle: "Qué se comparte",
      hubBody:
        "No se envía nada hasta que lo permitas para un proveedor. Puedes retirarlo en cada tarjeta.",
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
      policy:
        "{{destination}} 按其自己的条款使用这些数据，我们无法控制。你可随时在“AI 与智能体”中撤回。",
      deny: "不允许",
      allow: "允许",
      noticeLabel: "数据共享",
      noticeTitle: "数据共享",
      noticeBody:
        "允许后，它会收到收款方和类别名称以及你的 API 密钥。绝不包括金额、日期、账户或备注。",
      statusAllowed: "已允许 {{destination}}。",
      statusNotAllowed: "未允许。不会向 {{destination}} 发送任何内容。",
      withdraw: "撤回许可",
      review: "查看并允许",
      declined: "未发送任何内容。",
      hubTitle: "共享的内容",
      hubBody: "在你为提供商允许之前，不会发送任何内容。可在每张卡片上撤回。",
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
      policy:
        "{{destination}} gebruikt ze volgens eigen voorwaarden. Dat beheren wij niet. Je kunt het altijd intrekken bij AI en agents.",
      deny: "Niet toestaan",
      allow: "Toestaan",
      noticeLabel: "Gegevens delen",
      noticeTitle: "Gegevens delen",
      noticeBody:
        "Als je het toestaat, krijgt het namen van begunstigden en categorieën en je API-sleutel. Nooit bedragen, datums, rekeningen of notities.",
      statusAllowed: "Toegestaan voor {{destination}}.",
      statusNotAllowed:
        "Niet toegestaan. Er wordt niets naar {{destination}} gestuurd.",
      withdraw: "Toestemming intrekken",
      review: "Bekijken en toestaan",
      declined: "Er is niets verstuurd.",
      hubTitle: "Wat wordt gedeeld",
      hubBody:
        "Er wordt niets verstuurd totdat je het voor een provider toestaat. Intrekken kan op elke kaart.",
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
      policy:
        "{{destination}} இதைத் தன் சொந்த விதிகளின்படி பயன்படுத்தும். அதை நாங்கள் கட்டுப்படுத்த முடியாது. AI மற்றும் முகவர்கள் பகுதியில் எப்போதும் திரும்பப் பெறலாம்.",
      deny: "அனுமதிக்க வேண்டாம்",
      allow: "அனுமதி",
      noticeLabel: "தரவுப் பகிர்வு",
      noticeTitle: "தரவுப் பகிர்வு",
      noticeBody:
        "அனுமதித்தால், பெறுநர் மற்றும் வகை பெயர்களையும் உங்கள் API விசையையும் பெறும். தொகைகள், தேதிகள், கணக்குகள், குறிப்புகள் ஒருபோதும் இல்லை.",
      statusAllowed: "{{destination}} க்கு அனுமதிக்கப்பட்டது.",
      statusNotAllowed:
        "அனுமதிக்கப்படவில்லை. {{destination}} க்கு எதுவும் அனுப்பப்படாது.",
      withdraw: "அனுமதியைத் திரும்பப் பெறு",
      review: "பார்த்து அனுமதி",
      declined: "எதுவும் அனுப்பப்படவில்லை.",
      hubTitle: "என்ன பகிரப்படுகிறது",
      hubBody:
        "ஒரு வழங்குநருக்கு நீங்கள் அனுமதிக்கும் வரை எதுவும் அனுப்பப்படாது. ஒவ்வொரு அட்டையிலும் திரும்பப் பெறலாம்.",
      hubPolicy: "தனியுரிமைக் கொள்கை",
    },
  },
};
