import type { AreaTranslations } from "./types";

/**
 * The Settings screen beyond the cards that were translated earlier. Machine-written: ask a native speaker to review.
 */
export const settingsScreen: AreaTranslations = {
  en: {
    settings: {
      page: {
        title: "Ledger",
        subtitle: "Manage application preferences and data",
        currencySet: "Default currency set to {{currency}}.",
      },
      ai: {
        title: "AI integrations (BYOK)",
        description:
          "Manage your AI model providers. Keys are stored locally in your browser.",
        privacy: "Review privacy policy →",
        manageProviders: "Manage providers",
        manageProvidersLink: "Manage providers →",
        defaultProvider: "Default AI provider",
        selectProvider: "Select an AI provider",
        none: "None (Disabled)",
        noModel: "None",
        noModelParen: "(None)",
        apiKeyFor: "API Key for {{name}}",
        apiKeyPlaceholder: "Enter your {{name}} API key",
        keySaved: "API Key saved locally.",
        getKey: "Get your key:",
        model: "Model",
        endpoint: "Endpoint",
        selectHint:
          "Select a provider from the list or add a custom one in the management module to enable AI-powered features.",
        preferenceUpdated: "AI Provider preference updated.",
      },
      sync: {
        title: "Cross-device continuity",
        description:
          "Keep your data in sync across devices by choosing a shared location.",
        toggle: "Automatically sync across devices",
        recommendationTitle: "Recommendation",
        recommendation:
          "Pick a folder that iCloud, Google Drive or Dropbox syncs to have your backups on your other devices too.",
        location: "Sync location",
        unsupported:
          "Your browser does not support local folder sync. Please use Chrome, Edge, or the Vaulted Money desktop app.",
        selectFolder: "Select folder",
        folderUpdated: "Sync folder location updated.",
        grantAccess: "Grant access",
        accessRestored: "Access restored to sync folder.",
      },
      about: {
        title: "About",
        licenses: "Open source licenses",
        version: "Version",
        support: "Support development",
      },
    },
  },
  es: {
    settings: {
      page: {
        title: "Libro",
        subtitle: "Gestiona las preferencias y los datos de la aplicación",
        currencySet: "Moneda predeterminada establecida en {{currency}}.",
      },
      ai: {
        title: "Integraciones de IA (BYOK)",
        description:
          "Gestiona tus proveedores de modelos de IA. Las claves se guardan localmente en tu navegador.",
        privacy: "Revisar la política de privacidad →",
        manageProviders: "Gestionar proveedores",
        manageProvidersLink: "Gestionar proveedores →",
        defaultProvider: "Proveedor de IA predeterminado",
        selectProvider: "Selecciona un proveedor de IA",
        none: "Ninguno (desactivado)",
        noModel: "Ninguno",
        noModelParen: "(Ninguno)",
        apiKeyFor: "Clave de API de {{name}}",
        apiKeyPlaceholder: "Introduce tu clave de API de {{name}}",
        keySaved: "Clave de API guardada localmente.",
        getKey: "Obtén tu clave:",
        model: "Modelo",
        endpoint: "Punto de conexión",
        selectHint:
          "Selecciona un proveedor de la lista o añade uno personalizado en el módulo de gestión para activar las funciones con IA.",
        preferenceUpdated: "Preferencia de proveedor de IA actualizada.",
      },
      sync: {
        title: "Continuidad entre dispositivos",
        description:
          "Mantén tus datos sincronizados entre dispositivos eligiendo una ubicación compartida.",
        toggle: "Sincronizar automáticamente entre dispositivos",
        recommendationTitle: "Recomendación",
        recommendation:
          "Elige una carpeta que sincronice iCloud, Google Drive o Dropbox para tener tus copias también en tus otros dispositivos.",
        location: "Ubicación de sincronización",
        unsupported:
          "Tu navegador no admite la sincronización de carpetas locales. Usa Chrome, Edge o la aplicación de escritorio de Vaulted Money.",
        selectFolder: "Seleccionar carpeta",
        folderUpdated: "Ubicación de la carpeta de sincronización actualizada.",
        grantAccess: "Conceder acceso",
        accessRestored: "Acceso a la carpeta de sincronización restaurado.",
      },
      about: {
        title: "Acerca de",
        licenses: "Licencias de código abierto",
        version: "Versión",
        support: "Apoyar el desarrollo",
      },
    },
  },
  zh: {
    settings: {
      page: {
        title: "账本",
        subtitle: "管理应用偏好设置和数据",
        currencySet: "默认货币已设为 {{currency}}。",
      },
      ai: {
        title: "AI 集成（自带密钥）",
        description: "管理您的 AI 模型提供商。密钥仅保存在您浏览器的本地。",
        privacy: "查看隐私政策 →",
        manageProviders: "管理提供商",
        manageProvidersLink: "管理提供商 →",
        defaultProvider: "默认 AI 提供商",
        selectProvider: "选择 AI 提供商",
        none: "无（已禁用）",
        noModel: "无",
        noModelParen: "（无）",
        apiKeyFor: "{{name}} 的 API 密钥",
        apiKeyPlaceholder: "输入您的 {{name}} API 密钥",
        keySaved: "API 密钥已保存在本地。",
        getKey: "获取密钥：",
        model: "模型",
        endpoint: "接口地址",
        selectHint:
          "请从列表中选择提供商，或在管理模块中添加自定义提供商，以启用 AI 功能。",
        preferenceUpdated: "AI 提供商偏好已更新。",
      },
      sync: {
        title: "跨设备同步",
        description: "选择一个共享位置，让您的数据在各设备间保持同步。",
        toggle: "在设备间自动同步",
        recommendationTitle: "建议",
        recommendation:
          "选择由 iCloud、Google Drive 或 Dropbox 同步的文件夹，备份就会同时出现在您的其他设备上。",
        location: "同步位置",
        unsupported:
          "您的浏览器不支持本地文件夹同步。请使用 Chrome、Edge 或 Vaulted Money 桌面应用。",
        selectFolder: "选择文件夹",
        folderUpdated: "同步文件夹位置已更新。",
        grantAccess: "授予访问权限",
        accessRestored: "已恢复对同步文件夹的访问。",
      },
      about: {
        title: "关于",
        licenses: "开源许可证",
        version: "版本",
        support: "支持开发",
      },
    },
  },
  nl: {
    settings: {
      page: {
        title: "Grootboek",
        subtitle: "Beheer de voorkeuren en gegevens van de app",
        currencySet: "Standaardvaluta ingesteld op {{currency}}.",
      },
      ai: {
        title: "AI-integraties (BYOK)",
        description:
          "Beheer je AI-modelaanbieders. Sleutels worden lokaal in je browser opgeslagen.",
        privacy: "Privacybeleid bekijken →",
        manageProviders: "Aanbieders beheren",
        manageProvidersLink: "Aanbieders beheren →",
        defaultProvider: "Standaard AI-aanbieder",
        selectProvider: "Kies een AI-aanbieder",
        none: "Geen (uitgeschakeld)",
        noModel: "Geen",
        noModelParen: "(Geen)",
        apiKeyFor: "API-sleutel voor {{name}}",
        apiKeyPlaceholder: "Voer je {{name}} API-sleutel in",
        keySaved: "API-sleutel lokaal opgeslagen.",
        getKey: "Haal je sleutel op:",
        model: "Model",
        endpoint: "Eindpunt",
        selectHint:
          "Kies een aanbieder uit de lijst of voeg er een eigen toe in de beheermodule om AI-functies in te schakelen.",
        preferenceUpdated: "Voorkeur voor AI-aanbieder bijgewerkt.",
      },
      sync: {
        title: "Continuïteit tussen apparaten",
        description:
          "Houd je gegevens synchroon tussen apparaten door een gedeelde locatie te kiezen.",
        toggle: "Automatisch synchroniseren tussen apparaten",
        recommendationTitle: "Aanbeveling",
        recommendation:
          "Kies een map die iCloud, Google Drive of Dropbox synchroniseert, dan staan je back-ups ook op je andere apparaten.",
        location: "Synchronisatielocatie",
        unsupported:
          "Je browser ondersteunt geen synchronisatie met een lokale map. Gebruik Chrome, Edge of de Vaulted Money-desktopapp.",
        selectFolder: "Map kiezen",
        folderUpdated: "Locatie van de synchronisatiemap bijgewerkt.",
        grantAccess: "Toegang verlenen",
        accessRestored: "Toegang tot de synchronisatiemap hersteld.",
      },
      about: {
        title: "Over",
        licenses: "Open-sourcelicenties",
        version: "Versie",
        support: "Ontwikkeling steunen",
      },
    },
  },
  ta: {
    settings: {
      page: {
        title: "பேரேடு",
        subtitle: "பயன்பாட்டின் விருப்பங்களையும் தரவையும் நிர்வகிக்கவும்",
        currencySet: "இயல்புநிலை நாணயம் {{currency}} ஆக அமைக்கப்பட்டது.",
      },
      ai: {
        title: "AI ஒருங்கிணைப்புகள் (BYOK)",
        description:
          "உங்கள் AI மாதிரி வழங்குநர்களை நிர்வகிக்கவும். விசைகள் உங்கள் உலாவியில் உள்ளூரிலேயே சேமிக்கப்படும்.",
        privacy: "தனியுரிமைக் கொள்கையைப் பார் →",
        manageProviders: "வழங்குநர்களை நிர்வகி",
        manageProvidersLink: "வழங்குநர்களை நிர்வகி →",
        defaultProvider: "இயல்புநிலை AI வழங்குநர்",
        selectProvider: "AI வழங்குநரைத் தேர்ந்தெடு",
        none: "எதுவுமில்லை (முடக்கப்பட்டது)",
        noModel: "எதுவுமில்லை",
        noModelParen: "(எதுவுமில்லை)",
        apiKeyFor: "{{name}} க்கான API விசை",
        apiKeyPlaceholder: "உங்கள் {{name}} API விசையை உள்ளிடவும்",
        keySaved: "API விசை உள்ளூரில் சேமிக்கப்பட்டது.",
        getKey: "உங்கள் விசையைப் பெறுங்கள்:",
        model: "மாதிரி",
        endpoint: "முனையம்",
        selectHint:
          "AI அம்சங்களை இயக்க, பட்டியலிலிருந்து ஒரு வழங்குநரைத் தேர்ந்தெடுக்கவும் அல்லது மேலாண்மைப் பகுதியில் தனிப்பயன் ஒன்றைச் சேர்க்கவும்.",
        preferenceUpdated: "AI வழங்குநர் விருப்பம் புதுப்பிக்கப்பட்டது.",
      },
      sync: {
        title: "சாதனங்களுக்கு இடையிலான தொடர்ச்சி",
        description:
          "பகிரப்பட்ட இடத்தைத் தேர்ந்தெடுத்து சாதனங்கள் முழுவதும் உங்கள் தரவை ஒத்திசைவாக வைத்திருங்கள்.",
        toggle: "சாதனங்கள் முழுவதும் தானாக ஒத்திசை",
        recommendationTitle: "பரிந்துரை",
        recommendation:
          "iCloud, Google Drive அல்லது Dropbox ஒத்திசைக்கும் கோப்புறையைத் தேர்ந்தெடுத்தால், உங்கள் காப்புப்பிரதிகள் மற்ற சாதனங்களிலும் கிடைக்கும்.",
        location: "ஒத்திசைவு இடம்",
        unsupported:
          "உங்கள் உலாவி உள்ளூர் கோப்புறை ஒத்திசைவை ஆதரிக்கவில்லை. Chrome, Edge அல்லது Vaulted Money டெஸ்க்டாப் பயன்பாட்டைப் பயன்படுத்தவும்.",
        selectFolder: "கோப்புறையைத் தேர்ந்தெடு",
        folderUpdated: "ஒத்திசைவு கோப்புறை இடம் புதுப்பிக்கப்பட்டது.",
        grantAccess: "அணுகலை வழங்கு",
        accessRestored: "ஒத்திசைவு கோப்புறைக்கான அணுகல் மீட்டெடுக்கப்பட்டது.",
      },
      about: {
        title: "பற்றி",
        licenses: "திறந்த மூல உரிமங்கள்",
        version: "பதிப்பு",
        support: "மேம்பாட்டுக்கு ஆதரவளிக்கவும்",
      },
    },
  },
};
