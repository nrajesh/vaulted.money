import type { AreaTranslations } from "./types";

/**
 * Keys that code referenced with a default value but no bundle defined, so every language showed English. Machine-written: ask a native speaker to review.
 */
export const shell: AreaTranslations = {
  en: {
    pages: {
      currencies: {
        searchTrigger: "Search currencies...",
      },
    },
    home: {
      actions: {
        home: "Home",
      },
    },
    layout: {
      toggleTheme: "Toggle theme",
      addTransaction: "Add transaction",
      nav: {
        primary: "Primary",
        more: "More",
      },
      footer: {
        copyright: "© {{years}} Imaginest",
        forYourFinancial: "For your financial ",
      },
    },
    dialogs: {
      addEditTransaction: {
        fields: {
          mobileAccount: "Account",
          mobilePayeeAccount: "Payee or account",
          mobilePayee: "Payee",
          mobileAmount: "Amount",
          mobileReceivingAmount: "Receiving",
          mobileNotes: "Notes",
          mobileRepeat: "Repeats",
          mobileRecurrenceEnds: "Ends",
        },
        placeholders: {
          mobileChoose: "Choose",
          mobileOptional: "Optional",
        },
      },
    },
    settings: {
      api: {
        title: "Local API",
        outdatedDesktop:
          "This desktop build does not include the Local API. Update or rebuild the desktop app to use it.",
        desktopOnly:
          "The Local API is available in the desktop app only. The web and mobile apps cannot host a local server.",
        tokenRegenerated:
          "New token generated. Update any client using the old one.",
        description:
          "Lets scripts and AI agents on this computer use your data. Only apps on this computer can reach it. What an agent reads goes to its AI provider.",
        enable: "Enable local API",
        started: "API enabled",
        stopped: "API disabled",
        port: "Port",
        portChanged: "Port updated",
        baseUrl: "Base URL",
        copyUrl: "Copy base URL",
        token: "Access token",
        showToken: "Show or hide token",
        copyToken: "Copy token",
        regenerate: "Generate new token",
        usageTitle: "Try it",
      },
    },
    common: {
      save: "Save",
    },
    management: {
      manageYour: "Manage your {{name}}",
    },
  },
  es: {
    pages: {
      currencies: {
        searchTrigger: "Buscar monedas...",
      },
    },
    home: {
      actions: {
        home: "Inicio",
      },
    },
    layout: {
      toggleTheme: "Cambiar tema",
      addTransaction: "Añadir transacción",
      nav: {
        primary: "Principal",
        more: "Más",
      },
      footer: {
        copyright: "© {{years}} Imaginest",
        forYourFinancial: "Para tu libertad ",
      },
    },
    dialogs: {
      addEditTransaction: {
        fields: {
          mobileAccount: "Cuenta",
          mobilePayeeAccount: "Beneficiario o cuenta",
          mobilePayee: "Beneficiario",
          mobileAmount: "Importe",
          mobileReceivingAmount: "Recibe",
          mobileNotes: "Notas",
          mobileRepeat: "Se repite",
          mobileRecurrenceEnds: "Termina",
        },
        placeholders: {
          mobileChoose: "Elegir",
          mobileOptional: "Opcional",
        },
      },
    },
    settings: {
      api: {
        title: "API local",
        outdatedDesktop:
          "Esta versión de escritorio no incluye la API local. Actualiza o recompila la aplicación de escritorio para usarla.",
        desktopOnly:
          "La API local solo está disponible en la aplicación de escritorio. Las apps web y móviles no pueden alojar un servidor local.",
        tokenRegenerated:
          "Se generó un token nuevo. Actualiza cualquier cliente que use el anterior.",
        description:
          "Permite que scripts y agentes de IA de este ordenador usen tus datos. Solo las apps de este ordenador pueden acceder. Lo que lee un agente se envía a su proveedor de IA.",
        enable: "Activar API local",
        started: "API activada",
        stopped: "API desactivada",
        port: "Puerto",
        portChanged: "Puerto actualizado",
        baseUrl: "URL base",
        copyUrl: "Copiar URL base",
        token: "Token de acceso",
        showToken: "Mostrar u ocultar token",
        copyToken: "Copiar token",
        regenerate: "Generar token nuevo",
        usageTitle: "Pruébalo",
      },
    },
    common: {
      save: "Guardar",
    },
    management: {
      manageYour: "Gestionar {{name}}",
    },
  },
  zh: {
    pages: {
      currencies: {
        searchTrigger: "搜索货币...",
      },
    },
    home: {
      actions: {
        home: "首页",
      },
    },
    layout: {
      toggleTheme: "切换主题",
      addTransaction: "添加交易",
      nav: {
        primary: "主导航",
        more: "更多",
      },
      footer: {
        copyright: "© {{years}} Imaginest",
        forYourFinancial: "助你实现财务 ",
      },
    },
    dialogs: {
      addEditTransaction: {
        fields: {
          mobileAccount: "账户",
          mobilePayeeAccount: "收款方或账户",
          mobilePayee: "收款方",
          mobileAmount: "金额",
          mobileReceivingAmount: "转入",
          mobileNotes: "备注",
          mobileRepeat: "重复",
          mobileRecurrenceEnds: "结束",
        },
        placeholders: {
          mobileChoose: "选择",
          mobileOptional: "可选",
        },
      },
    },
    settings: {
      api: {
        title: "本地 API",
        outdatedDesktop:
          "此桌面版本不包含本地 API。请更新或重新构建桌面应用以使用它。",
        desktopOnly:
          "本地 API 仅在桌面应用中可用。网页版和移动版应用无法托管本地服务器。",
        tokenRegenerated: "已生成新令牌。请更新所有使用旧令牌的客户端。",
        description:
          "让这台电脑上的脚本和 AI 智能体使用您的数据。只有这台电脑上的应用可以访问。智能体读取的内容会发送给其 AI 提供商。",
        enable: "启用本地 API",
        started: "API 已启用",
        stopped: "API 已停用",
        port: "端口",
        portChanged: "端口已更新",
        baseUrl: "基础 URL",
        copyUrl: "复制基础 URL",
        token: "访问令牌",
        showToken: "显示或隐藏令牌",
        copyToken: "复制令牌",
        regenerate: "生成新令牌",
        usageTitle: "试一试",
      },
    },
    common: {
      save: "保存",
    },
    management: {
      manageYour: "管理{{name}}",
    },
  },
  nl: {
    pages: {
      currencies: {
        searchTrigger: "Zoek valuta...",
      },
    },
    home: {
      actions: {
        home: "Home",
      },
    },
    layout: {
      toggleTheme: "Thema wisselen",
      addTransaction: "Transactie toevoegen",
      nav: {
        primary: "Hoofdnavigatie",
        more: "Meer",
      },
      footer: {
        copyright: "© {{years}} Imaginest",
        forYourFinancial: "Voor jouw financiële ",
      },
    },
    dialogs: {
      addEditTransaction: {
        fields: {
          mobileAccount: "Rekening",
          mobilePayeeAccount: "Begunstigde of rekening",
          mobilePayee: "Begunstigde",
          mobileAmount: "Bedrag",
          mobileReceivingAmount: "Ontvangt",
          mobileNotes: "Notities",
          mobileRepeat: "Herhaalt",
          mobileRecurrenceEnds: "Eindigt",
        },
        placeholders: {
          mobileChoose: "Kies",
          mobileOptional: "Optioneel",
        },
      },
    },
    settings: {
      api: {
        title: "Lokale API",
        outdatedDesktop:
          "Deze desktopversie bevat de lokale API niet. Werk de desktop-app bij of bouw hem opnieuw om hem te gebruiken.",
        desktopOnly:
          "De lokale API is alleen beschikbaar in de desktop-app. De web- en mobiele apps kunnen geen lokale server hosten.",
        tokenRegenerated:
          "Nieuw token gegenereerd. Werk elke client bij die het oude gebruikt.",
        description:
          "Laat scripts en AI-agents op deze computer je gegevens gebruiken. Alleen apps op deze computer kunnen erbij. Wat een agent leest, gaat naar zijn AI-provider.",
        enable: "Lokale API inschakelen",
        started: "API ingeschakeld",
        stopped: "API uitgeschakeld",
        port: "Poort",
        portChanged: "Poort bijgewerkt",
        baseUrl: "Basis-URL",
        copyUrl: "Basis-URL kopiëren",
        token: "Toegangstoken",
        showToken: "Token tonen of verbergen",
        copyToken: "Token kopiëren",
        regenerate: "Nieuw token genereren",
        usageTitle: "Probeer het",
      },
    },
    common: {
      save: "Opslaan",
    },
    management: {
      manageYour: "{{name}} beheren",
    },
  },
  ta: {
    pages: {
      currencies: {
        searchTrigger: "நாணயங்களைத் தேடு...",
      },
    },
    home: {
      actions: {
        home: "முகப்பு",
      },
    },
    layout: {
      toggleTheme: "தீமை மாற்று",
      addTransaction: "பரிவர்த்தனை சேர்க்கவும்",
      nav: {
        primary: "முதன்மை",
        more: "மேலும்",
      },
      footer: {
        copyright: "© {{years}} Imaginest",
        forYourFinancial: "உங்கள் ",
      },
    },
    dialogs: {
      addEditTransaction: {
        fields: {
          mobileAccount: "கணக்கு",
          mobilePayeeAccount: "பெறுநர் அல்லது கணக்கு",
          mobilePayee: "பெறுநர்",
          mobileAmount: "தொகை",
          mobileReceivingAmount: "பெறுவது",
          mobileNotes: "குறிப்புகள்",
          mobileRepeat: "மீண்டும்",
          mobileRecurrenceEnds: "முடிவு",
        },
        placeholders: {
          mobileChoose: "தேர்வு செய்",
          mobileOptional: "விருப்பம்",
        },
      },
    },
    settings: {
      api: {
        title: "உள்ளூர் API",
        outdatedDesktop:
          "இந்த டெஸ்க்டாப் பதிப்பில் உள்ளூர் API இல்லை. அதைப் பயன்படுத்த டெஸ்க்டாப் பயன்பாட்டைப் புதுப்பிக்கவும் அல்லது மீண்டும் உருவாக்கவும்.",
        desktopOnly:
          "உள்ளூர் API டெஸ்க்டாப் பயன்பாட்டில் மட்டுமே கிடைக்கும். வலை மற்றும் மொபைல் பயன்பாடுகள் உள்ளூர் சேவையகத்தை இயக்க முடியாது.",
        tokenRegenerated:
          "புதிய டோக்கன் உருவாக்கப்பட்டது. பழையதைப் பயன்படுத்தும் கிளையன்ட்களைப் புதுப்பிக்கவும்.",
        description:
          "இந்தக் கணினியில் உள்ள ஸ்கிரிப்டுகளும் AI முகவர்களும் உங்கள் தரவைப் பயன்படுத்த அனுமதிக்கிறது. இந்தக் கணினியில் உள்ள ஆப்ஸ் மட்டுமே இதை அணுக முடியும். முகவர் படிப்பவை அதன் AI வழங்குநருக்கு அனுப்பப்படும்.",
        enable: "உள்ளூர் API ஐ இயக்கு",
        started: "API இயக்கப்பட்டது",
        stopped: "API முடக்கப்பட்டது",
        port: "போர்ட்",
        portChanged: "போர்ட் புதுப்பிக்கப்பட்டது",
        baseUrl: "அடிப்படை URL",
        copyUrl: "அடிப்படை URL ஐ நகலெடு",
        token: "அணுகல் டோக்கன்",
        showToken: "டோக்கனைக் காட்டு அல்லது மறை",
        copyToken: "டோக்கனை நகலெடு",
        regenerate: "புதிய டோக்கனை உருவாக்கு",
        usageTitle: "முயற்சித்துப் பார்",
      },
    },
    common: {
      save: "சேமி",
    },
    management: {
      manageYour: "{{name}} நிர்வகி",
    },
  },
};
