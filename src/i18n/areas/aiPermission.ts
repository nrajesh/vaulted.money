import type { AreaTranslations } from "./types";

/**
 * The permission screen shown before anything is sent to an AI provider, the
 * "Data sharing" notice beside each provider, and the explanation at the top
 * of the provider list (App Review 5.1.1(i) and 5.1.2(i)).
 * Machine-written for es, zh, nl and ta: ask a native speaker to review.
 */
export const aiPermission: AreaTranslations = {
  en: {
    aiPermission: {
      title: "Allow Vaulted Money to send data to {{destination}}?",
      who: "{{destination}} is an outside AI service, not part of Vaulted Money. Vaulted Money has no server and never sees this data.",
      whoCustom:
        "{{destination}} is an address you entered. Whoever runs it receives this data. That may be another computer or a company.",
      whatHeading: "What would be sent:",
      sendNames:
        'Payee names, such as "Starbucks", and the names of your categories and sub-categories, when you ask for category suggestions.',
      sendKey:
        "Your API key and a short test message, when you test the connection or load the list of models.",
      never:
        "Never sent: amounts, dates, accounts, notes or any other part of your ledger.",
      policy:
        "{{destination}} handles this data under its own privacy policy. Nothing is sent unless you allow it, and you can take your permission back any time under AI & agents.",
      deny: "Don't allow",
      allow: "Allow sending",
      noticeLabel: "Data sharing",
      noticeTitle: "Data sharing",
      noticeBody:
        "If you allow it, this provider can receive payee names and the names of your categories and sub-categories, and your API key with a short test message. Amounts, dates, accounts and notes are never sent.",
      statusAllowed: "Allowed: {{destination}} may receive this data.",
      statusNotAllowed:
        "Not allowed yet. Nothing is sent to {{destination}} until you allow it.",
      withdraw: "Withdraw permission",
      review: "Review and allow sending",
      declined: "Nothing was sent. Allow sending to try this.",
      hubTitle: "What is shared, and with whom",
      hubBody:
        "With AI on, a provider receives data only after you allow it, and only what is listed here. Each provider below shows its status and lets you withdraw permission.",
      hubPolicy: "Read the privacy policy",
    },
  },
  es: {
    aiPermission: {
      title: "¿Permitir que Vaulted Money envíe datos a {{destination}}?",
      who: "{{destination}} es un servicio de IA externo, ajeno a Vaulted Money. Vaulted Money no tiene servidor y nunca ve estos datos.",
      whoCustom:
        "{{destination}} es una dirección que introdujiste. Quien la gestione recibe estos datos. Puede ser otro ordenador o una empresa.",
      whatHeading: "Qué se enviaría:",
      sendNames:
        'Nombres de beneficiarios, como "Starbucks", y los nombres de tus categorías y subcategorías, cuando pides sugerencias de categoría.',
      sendKey:
        "Tu clave de API y un mensaje de prueba corto, cuando pruebas la conexión o cargas la lista de modelos.",
      never:
        "Nunca se envía: importes, fechas, cuentas, notas ni ninguna otra parte de tu libro.",
      policy:
        "{{destination}} trata estos datos según su propia política de privacidad. No se envía nada si no lo permites, y puedes retirar el permiso cuando quieras en IA y agentes.",
      deny: "No permitir",
      allow: "Permitir el envío",
      noticeLabel: "Uso compartido de datos",
      noticeTitle: "Uso compartido de datos",
      noticeBody:
        "Si lo permites, este proveedor puede recibir nombres de beneficiarios y los nombres de tus categorías y subcategorías, y tu clave de API con un mensaje de prueba corto. Nunca se envían importes, fechas, cuentas ni notas.",
      statusAllowed: "Permitido: {{destination}} puede recibir estos datos.",
      statusNotAllowed:
        "Aún no permitido. No se envía nada a {{destination}} hasta que lo permitas.",
      withdraw: "Retirar el permiso",
      review: "Revisar y permitir el envío",
      declined: "No se envió nada. Permite el envío para probarlo.",
      hubTitle: "Qué se comparte y con quién",
      hubBody:
        "Con la IA activada, un proveedor solo recibe datos después de que lo permitas, y solo lo que figura aquí. Cada proveedor de abajo muestra su estado y te deja retirar el permiso.",
      hubPolicy: "Leer la política de privacidad",
    },
  },
  zh: {
    aiPermission: {
      title: "允许 Vaulted Money 向 {{destination}} 发送数据吗？",
      who: "{{destination}} 是外部 AI 服务，不属于 Vaulted Money。Vaulted Money 没有服务器，也看不到这些数据。",
      whoCustom:
        "{{destination}} 是你输入的地址。运行该地址的一方会收到这些数据，可能是另一台电脑或某家公司。",
      whatHeading: "将发送的内容：",
      sendNames:
        "你请求类别建议时：收款方名称（如“Starbucks”）以及你的类别和子类别名称。",
      sendKey:
        "你测试连接或加载模型列表时：你的 API 密钥和一条简短的测试消息。",
      never: "绝不发送：金额、日期、账户、备注或账本中的其他任何内容。",
      policy:
        "{{destination}} 按其自己的隐私政策处理这些数据。未经你允许不会发送任何内容，你可以随时在“AI 与智能体”中撤回许可。",
      deny: "不允许",
      allow: "允许发送",
      noticeLabel: "数据共享",
      noticeTitle: "数据共享",
      noticeBody:
        "如果你允许，此提供商可以收到收款方名称、你的类别和子类别名称，以及你的 API 密钥和一条简短的测试消息。金额、日期、账户和备注绝不会发送。",
      statusAllowed: "已允许：{{destination}} 可以接收这些数据。",
      statusNotAllowed:
        "尚未允许。在你允许之前，不会向 {{destination}} 发送任何内容。",
      withdraw: "撤回许可",
      review: "查看并允许发送",
      declined: "未发送任何内容。允许发送后再试。",
      hubTitle: "共享什么、与谁共享",
      hubBody:
        "开启 AI 后，只有在你允许之后，提供商才会收到数据，且仅限此处列出的内容。下方每个提供商都会显示状态，并可撤回许可。",
      hubPolicy: "阅读隐私政策",
    },
  },
  nl: {
    aiPermission: {
      title: "Vaulted Money toestaan gegevens te sturen naar {{destination}}?",
      who: "{{destination}} is een externe AI-dienst en geen onderdeel van Vaulted Money. Vaulted Money heeft geen server en ziet deze gegevens nooit.",
      whoCustom:
        "{{destination}} is een adres dat je zelf hebt ingevoerd. Wie dat beheert, ontvangt deze gegevens. Dat kan een andere computer of een bedrijf zijn.",
      whatHeading: "Wat er verstuurd zou worden:",
      sendNames:
        'Namen van begunstigden, zoals "Starbucks", en de namen van je categorieën en subcategorieën, wanneer je om categoriesuggesties vraagt.',
      sendKey:
        "Je API-sleutel en een kort testbericht, wanneer je de verbinding test of de lijst met modellen laadt.",
      never:
        "Nooit verstuurd: bedragen, datums, rekeningen, notities of enig ander deel van je boekhouding.",
      policy:
        "{{destination}} verwerkt deze gegevens volgens het eigen privacybeleid. Er wordt niets verstuurd zonder jouw toestemming, en je kunt je toestemming altijd intrekken bij AI en agents.",
      deny: "Niet toestaan",
      allow: "Verzenden toestaan",
      noticeLabel: "Gegevens delen",
      noticeTitle: "Gegevens delen",
      noticeBody:
        "Als je dit toestaat, kan deze provider namen van begunstigden en de namen van je categorieën en subcategorieën ontvangen, plus je API-sleutel met een kort testbericht. Bedragen, datums, rekeningen en notities worden nooit verstuurd.",
      statusAllowed: "Toegestaan: {{destination}} mag deze gegevens ontvangen.",
      statusNotAllowed:
        "Nog niet toegestaan. Er wordt niets naar {{destination}} gestuurd totdat je het toestaat.",
      withdraw: "Toestemming intrekken",
      review: "Bekijken en verzenden toestaan",
      declined: "Er is niets verstuurd. Sta verzenden toe om het te proberen.",
      hubTitle: "Wat wordt gedeeld en met wie",
      hubBody:
        "Als AI aan staat, ontvangt een provider pas gegevens nadat je dat hebt toegestaan, en alleen wat hier staat. Elke provider hieronder toont zijn status en laat je de toestemming intrekken.",
      hubPolicy: "Lees het privacybeleid",
    },
  },
  ta: {
    aiPermission: {
      title: "{{destination}} க்கு தரவை அனுப்ப Vaulted Money ஐ அனுமதிக்கவா?",
      who: "{{destination}} என்பது வெளிப்புற AI சேவை; இது Vaulted Money இன் பகுதி அல்ல. Vaulted Money க்கு சொந்த சர்வர் இல்லை, இந்தத் தரவை அது ஒருபோதும் பார்ப்பதில்லை.",
      whoCustom:
        "{{destination}} என்பது நீங்கள் உள்ளிட்ட முகவரி. அதை இயக்குபவர் இந்தத் தரவைப் பெறுவார். அது வேறொரு கணினியாகவோ நிறுவனமாகவோ இருக்கலாம்.",
      whatHeading: "அனுப்பப்படுபவை:",
      sendNames:
        'வகை பரிந்துரைகளைக் கேட்கும்போது: "Starbucks" போன்ற பெறுநர் பெயர்கள், உங்கள் வகைகள் மற்றும் துணை வகைகளின் பெயர்கள்.',
      sendKey:
        "இணைப்பைச் சோதிக்கும்போது அல்லது மாதிரிகளின் பட்டியலை ஏற்றும்போது: உங்கள் API விசை மற்றும் ஒரு சிறிய சோதனைச் செய்தி.",
      never:
        "ஒருபோதும் அனுப்பப்படாதவை: தொகைகள், தேதிகள், கணக்குகள், குறிப்புகள் அல்லது உங்கள் பேரேட்டின் வேறு எந்தப் பகுதியும்.",
      policy:
        "{{destination}} இந்தத் தரவை தன் சொந்த தனியுரிமைக் கொள்கையின்படி கையாளும். நீங்கள் அனுமதிக்கும் வரை எதுவும் அனுப்பப்படாது; எப்போது வேண்டுமானாலும் AI மற்றும் முகவர்கள் பகுதியில் அனுமதியைத் திரும்பப் பெறலாம்.",
      deny: "அனுமதிக்க வேண்டாம்",
      allow: "அனுப்ப அனுமதி",
      noticeLabel: "தரவுப் பகிர்வு",
      noticeTitle: "தரவுப் பகிர்வு",
      noticeBody:
        "நீங்கள் அனுமதித்தால், இந்த வழங்குநர் பெறுநர் பெயர்கள், உங்கள் வகைகள் மற்றும் துணை வகைகளின் பெயர்கள், மேலும் உங்கள் API விசையையும் ஒரு சிறிய சோதனைச் செய்தியையும் பெறலாம். தொகைகள், தேதிகள், கணக்குகள், குறிப்புகள் ஒருபோதும் அனுப்பப்படாது.",
      statusAllowed: "அனுமதிக்கப்பட்டது: {{destination}} இந்தத் தரவைப் பெறலாம்.",
      statusNotAllowed:
        "இன்னும் அனுமதிக்கப்படவில்லை. நீங்கள் அனுமதிக்கும் வரை {{destination}} க்கு எதுவும் அனுப்பப்படாது.",
      withdraw: "அனுமதியைத் திரும்பப் பெறு",
      review: "பார்த்து அனுப்ப அனுமதி",
      declined: "எதுவும் அனுப்பப்படவில்லை. முயற்சிக்க அனுப்ப அனுமதிக்கவும்.",
      hubTitle: "என்ன பகிரப்படுகிறது, யாருடன்",
      hubBody:
        "AI இயக்கத்தில் இருக்கும்போது, நீங்கள் அனுமதித்த பின்னரே வழங்குநர் தரவைப் பெறும், அதுவும் இங்கே பட்டியலிடப்பட்டவை மட்டுமே. கீழே உள்ள ஒவ்வொரு வழங்குநரும் தன் நிலையைக் காட்டி, அனுமதியைத் திரும்பப் பெற விடுகிறது.",
      hubPolicy: "தனியுரிமைக் கொள்கையைப் படிக்கவும்",
    },
  },
};
