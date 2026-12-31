import type { AreaTranslations } from "./types";

/** New landing-page positioning and shipped-feature copy. */
export const homeLanding: AreaTranslations = {
  en: {
    home: {
      build: {
        tabs: {
          web: "Web app",
          desktop: "Desktop app (Electron)",
          android: "Android app",
          ios: "iOS simulator",
        },
      },
      commands: {
        source: {
          detail:
            "For developers. Needs Git, Node and pnpm. Each command builds one platform from the same code.",
          label: "Build from source",
        },
      },
      install: {
        iosDetail: "Get Vaulted Money on the App Store for iPhone and iPad.",
        androidDetail:
          "Get Vaulted Money on Google Play for Android phones and tablets.",
      },
      stores: {
        lead: "Pay once for the desktop app on Mac and Linux, with no subscription. The web edition is free; store apps and desktop installers are paid, with prices varying by country.",
        checkoutBy: "Checkout by Polar",
        desktopTitle: "Desktop app",
      },
      actions: {
        buyDesktop: "Buy the desktop app",
      },
      hero: {
        headline: "Secure, private money tracker",
        positioning:
          "Private, local-first money tracking. No account. Open source. Search needs no AI or cloud.",
        tryDemo: "Try it with demo data",
        videoLabel: "Vaulted Money product film",
        videoFullscreen: "Full screen",
      },
      demos: {
        title: "See it in action",
        intro:
          "Short videos of the real app. Nothing loads until you press play.",
        play: "Play video: {{title}}",
        comingSoon: "Coming soon",
        playlist: "Watch all the demos on YouTube",
        search: {
          title: "Search",
          body: "Ask in plain English. No AI or cloud needed.",
        },
        ai: {
          title: "AI, your call",
          body: "AI stays off until you switch it on.",
        },
        claude: {
          title: "AI agent - Meet Ledger",
          body: "A local LLM helps in importing years of transactions. One of many possibilities with AI.",
        },
        api: {
          title: "Your ledger, scriptable",
          body: "A documented API on your own computer.",
        },
        sync: {
          title: "One ledger, two devices",
          body: "Carry a ledger through a folder you choose.",
        },
        bills: {
          title: "Bills in, transactions out",
          body: "Scan a pile of bills on your device. Each bill stays attached.",
        },
        statement: {
          title: "Statements in, transactions out",
          body: "Import a bank statement PDF, even a password-protected one.",
        },
        note: {
          title: "Note it now, sort it later",
          body: "Just paid? Note the amount. The details can wait until you have a minute.",
        },
        siri: {
          title: "Just ask",
          body: "Ask Siri on your iPhone, fill in the form and save. Your books stay on your device.",
        },
        terminal: {
          title: "Your money from the terminal",
          body: "Short commands for Mac, Windows and Linux. The docs help you build them.",
        },
        ahead: {
          title: "See what's coming",
          body: "Next month's payments, with your balance after each one.",
        },
      },
      nav: {
        buy: "Buy",
        docs: "Docs",
        whatsNew: "What's new",
        build: "Build",
        search: "Search",
        differences: "How it differs",
      },
      search: {
        title: "Search in plain English",
        intro:
          "It understands dates, amounts and typos. In the app, the filters it finds show above your results, and you pick suggestions one at a time.",
        languageLabel: "Examples to type in the app's search box (English)",
        example1: "expenses over 20 last month in groceries",
        example2: "corner roast cofee since 2020",
        example3: "largest expense 2 weeks from today",
      },
      usage: {
        ai: {
          title: "AI, when you choose",
          description:
            "AI features are optional. Use them on your terms; connect an agent from desktop.",
        },
      },
      differences: {
        title: "How it differs",
        pocketTitle: "Phone for every day.",
        deskTitle: "Desktop for big ideas.",
        pocketDeskDescription:
          "Add and check on the go. Connect AI agents, run AI on your own computer and write scripts from your desk.",
        pocketDeskVideo: "Phone or desktop, in 30 seconds",
        privateTitle: "Private by design",
        privateDescription:
          "No account. Your data stays local unless exported.",
        searchTitle: "Plain-English search. No AI or cloud.",
        searchDescription:
          "Search runs locally. AI features are separate and optional.",
        agentTitle: "Connect your own AI agent (optional)",
        agentDescription: "Use MCP from the desktop app.",
        apiTitle: "Script with the Local API",
        apiDescription: "OpenAPI and Postman. Desktop app only.",
      },
      roadmap: {
        recentDescription: "Recent releases. Built in public.",
        journeyLink: "Watch the journey so far",
        shippedCount: "{{count}} shipped milestones",
        shippedSummary: "Shipped: search, MCP agents, desktop API.",
      },
      milestones: {
        recent: "Recent release",
        agentLabel: "AI & agents",
        stores: {
          window: "December 2026",
          title: "Vaulted Money in the app stores",
          summary:
            "Get the iPhone, iPad and Android apps in their stores, the Windows app in Microsoft Store, and desktop installers on Polar.",
          label: "Available",
        },
        search: {
          title: "Natural-language search",
          summary:
            "Dates, amounts, typos, and top results. Search box and API share logic.",
        },
        aiHub: {
          title: "AI hub and MCP agent connections",
          summary:
            "One AI switch. Connect Claude Code, Claude Desktop, or Codex through MCP on desktop.",
        },
        desktopOnPolar: {
          window: "November 2026",
          title: "Desktop app on Polar",
          summary:
            "One purchase covers Mac and Linux. Private and offline, with no licence check and no update check.",
        },
        localApiDetails: "Desktop Local API. OpenAPI and Postman collection.",
      },
    },
  },
  es: {
    home: {
      build: {
        tabs: {
          web: "Aplicación web",
          desktop: "Aplicación de escritorio (Electron)",
          android: "Aplicación Android",
          ios: "Simulador de iOS",
        },
      },
      commands: {
        source: {
          detail:
            "Para desarrolladores. Requiere Git, Node y pnpm. Cada comando compila una plataforma con el mismo código.",
          label: "Compilar desde el código",
        },
      },
      install: {
        iosDetail: "Obtén Vaulted Money en la App Store para iPhone y iPad.",
        androidDetail:
          "Obtén Vaulted Money en Google Play para teléfonos y tabletas Android.",
      },
      stores: {
        checkoutBy: "Pago a través de Polar",
        desktopTitle: "App de escritorio",
      },
      actions: {
        buyDesktop: "Compra la app de escritorio",
      },
      hero: {
        headline: "Control de dinero seguro y privado",
        positioning:
          "Dinero privado y local. Sin cuenta. Código abierto. Busca sin IA ni nube.",
        tryDemo: "Pruébalo con datos de ejemplo",
        videoLabel: "Película de Vaulted Money",
        videoFullscreen: "Pantalla completa",
      },
      demos: {
        title: "Míralo en acción",
        intro:
          "Vídeos cortos de la app real. Nada se carga hasta que pulsas reproducir.",
        play: "Reproducir vídeo: {{title}}",
        comingSoon: "Próximamente",
        playlist: "Ver todas las demos en YouTube",
        search: {
          title: "Buscar",
          body: "Busca con frases cotidianas. No necesitas IA ni la nube.",
        },
        ai: {
          title: "IA, tú decides",
          body: "La IA sigue apagada hasta que la enciendes.",
        },
        claude: {
          title: "Agente de IA y tu libro",
          body: "Un LLM local ayuda a importar años de movimientos. Una de las muchas posibilidades de la IA.",
        },
        api: {
          title: "Tu libro, programable",
          body: "Una API documentada en tu propio ordenador.",
        },
        sync: {
          title: "Un libro, dos dispositivos",
          body: "Lleva tu libro en una carpeta que tú eliges.",
        },
        bills: {
          title: "Facturas dentro, movimientos fuera",
          body: "Escanea un montón de facturas en tu dispositivo. Cada factura queda adjunta.",
        },
        statement: {
          title: "Extractos dentro, movimientos fuera",
          body: "Importa el PDF del extracto bancario, incluso si tiene contraseña.",
        },
        note: {
          title: "Anótalo ahora, ordénalo luego",
          body: "¿Acabas de pagar? Anota el importe. Los detalles pueden esperar a que tengas un minuto.",
        },
        siri: {
          title: "Solo pídelo",
          body: "Pídeselo a Siri en tu iPhone, rellena el formulario y guarda. Tus cuentas se quedan en tu dispositivo.",
        },
        terminal: {
          title: "Tu dinero desde la terminal",
          body: "Comandos cortos para Mac, Windows y Linux. La documentación te ayuda a crearlos.",
        },
        ahead: {
          title: "Mira lo que viene",
          body: "Los pagos del mes que viene, con tu saldo después de cada uno.",
        },
      },
      nav: {
        buy: "Comprar",
        docs: "Documentación",
        whatsNew: "Novedades",
        build: "Compilar",
        search: "Búsqueda",
        differences: "Qué lo hace diferente",
      },
      search: {
        title: "Busca en lenguaje natural",
        intro:
          "Entiende fechas, importes y errores de escritura. En la app, los filtros que encuentra aparecen sobre los resultados y eliges las sugerencias una a una.",
        languageLabel:
          "Ejemplos para escribir en el buscador de la app (en inglés)",
        example1: "expenses over 20 last month in groceries",
        example2: "corner roast cofee since 2020",
        example3: "largest expense 2 weeks from today",
      },
      usage: {
        ai: {
          title: "IA, cuando tú quieras",
          description:
            "Las funciones de IA son opcionales. Úsalas a tu manera y conecta agentes desde escritorio.",
        },
      },
      differences: {
        title: "Qué lo hace diferente",
        pocketTitle: "El móvil, para el día a día.",
        deskTitle: "El ordenador, para las grandes ideas.",
        pocketDeskDescription:
          "Anota y consulta donde estés. Conecta agentes de IA, usa IA en tu propio ordenador y crea scripts desde tu escritorio.",
        pocketDeskVideo: "Móvil u ordenador, en 30 segundos",
        privateTitle: "Privacidad desde el diseño",
        privateDescription:
          "Sin cuenta. Tus datos siguen locales, salvo que los exportes.",
        searchTitle: "Busca en lenguaje natural. Sin IA ni nube.",
        searchDescription:
          "La búsqueda funciona en local. Las funciones de IA son opcionales.",
        agentTitle: "Conecta tu propio agente de IA (opcional)",
        agentDescription: "Usa MCP desde la app de escritorio.",
        apiTitle: "Crea scripts con la API local",
        apiDescription: "OpenAPI y Postman. Solo en escritorio.",
      },
      roadmap: {
        recentDescription: "Novedades recientes. Desarrollo público.",
        journeyLink: "Mira el camino recorrido",
        shippedCount: "{{count}} hitos publicados",
        shippedSummary:
          "Ya disponibles: búsqueda, agentes MCP y API local de escritorio.",
      },
      milestones: {
        recent: "Lanzamiento reciente",
        agentLabel: "IA y agentes",
        stores: {
          window: "Diciembre de 2026",
          title: "Vaulted Money en las tiendas de aplicaciones",
          summary:
            "Compra las apps para iPhone, iPad y Android en sus tiendas, la app para Windows en Microsoft Store y los instaladores de escritorio en Polar. El precio varía según el país.",
          label: "Disponible",
        },
        search: {
          title: "Búsqueda en lenguaje natural",
          summary:
            "Fechas, importes, errores, máximos y mínimos. La búsqueda y la API comparten intérprete. Elige sugerencias una por una.",
        },
        aiHub: {
          title: "Centro de IA y conexiones de agentes MCP",
          summary:
            "Un interruptor controla las funciones de IA. Conecta Claude Code, Claude Desktop o Codex mediante MCP en escritorio.",
        },
        desktopOnPolar: {
          window: "Noviembre de 2026",
          title: "App de escritorio en Polar",
          summary:
            "Una sola compra cubre Mac y Linux. Privada y sin conexión, sin comprobación de licencia ni de actualizaciones.",
        },
        localApiDetails:
          "API local de escritorio. Especificación OpenAPI y colección de Postman.",
      },
    },
  },
  zh: {
    home: {
      build: {
        tabs: {
          web: "网页应用",
          desktop: "桌面应用（Electron）",
          android: "Android 应用",
          ios: "iOS 模拟器",
        },
      },
      commands: {
        source: {
          detail:
            "面向开发者。需要 Git、Node 和 pnpm。每条命令用同一套代码构建一个平台。",
          label: "从源码构建",
        },
      },
      install: {
        iosDetail: "在 App Store 获取适用于 iPhone 和 iPad 的 Vaulted Money。",
        androidDetail:
          "在 Google Play 获取适用于 Android 手机和平板的 Vaulted Money。",
      },
      stores: {
        checkoutBy: "通过 Polar 结账",
        desktopTitle: "桌面版",
      },
      actions: {
        buyDesktop: "购买桌面版应用",
      },
      hero: {
        headline: "安全、私密的记账工具",
        positioning:
          "私密、本地优先的记账。无需账户，开源。搜索无需 AI 或云服务。",
        tryDemo: "用示例数据试用",
        videoLabel: "Vaulted Money 产品影片",
        videoFullscreen: "全屏",
      },
      demos: {
        title: "看看实际效果",
        intro: "真实应用的短视频。点击播放前不会加载任何内容。",
        play: "播放视频：{{title}}",
        comingSoon: "即将推出",
        playlist: "在 YouTube 上观看所有演示",
        search: {
          title: "搜索",
          body: "用日常语言搜索，无需 AI 或云服务。",
        },
        ai: {
          title: "AI，由你决定",
          body: "在你打开之前，AI 一直关闭。",
        },
        claude: {
          title: "AI 智能体遇见账本",
          body: "本地 LLM 帮你导入多年的交易。这只是 AI 众多可能中的一种。",
        },
        api: {
          title: "账本可编程",
          body: "运行在你自己电脑上的、有文档的 API。",
        },
        sync: {
          title: "一个账本，两台设备",
          body: "通过你选择的文件夹携带账本。",
        },
        bills: {
          title: "账单进，交易出",
          body: "在设备上批量扫描账单，每张账单都附在交易上。",
        },
        statement: {
          title: "对账单进，交易出",
          body: "导入银行对账单 PDF，即使有密码保护也可以。",
        },
        note: {
          title: "先记下，稍后整理",
          body: "刚付完款？先记下金额，细节等有空再补。",
        },
        siri: {
          title: "说一声就行",
          body: "在 iPhone 上告诉 Siri，填好表单并保存。你的账本始终留在设备上。",
        },
        terminal: {
          title: "在终端里管钱",
          body: "适用于 Mac、Windows 和 Linux 的简短命令，文档会帮你写好。",
        },
        ahead: {
          title: "提前看到未来的账",
          body: "下个月的付款，以及每笔付款后的余额。",
        },
      },
      nav: {
        buy: "购买",
        docs: "文档",
        whatsNew: "新动态",
        build: "构建",
        search: "搜索",
        differences: "产品特点",
      },
      search: {
        title: "用日常语言搜索",
        intro:
          "它能理解日期、金额和拼写错误。在应用中，识别出的筛选条件会显示在结果上方，建议逐条选择。",
        languageLabel: "可在应用搜索框中输入的示例（英文）",
        example1: "expenses over 20 last month in groceries",
        example2: "corner roast cofee since 2020",
        example3: "largest expense 2 weeks from today",
      },
      usage: {
        ai: {
          title: "AI，由你选择",
          description: "AI 功能可选。按自己的方式使用，也可在桌面端连接助手。",
        },
      },
      differences: {
        title: "产品特点",
        pocketTitle: "手机，应对日常。",
        deskTitle: "电脑，实现大想法。",
        pocketDeskDescription:
          "随时随地记账、查账。在电脑上连接 AI 助手、在本机运行 AI，还能编写脚本。",
        pocketDeskVideo: "手机还是电脑，30 秒看懂",
        privateTitle: "隐私融入设计",
        privateDescription: "无需账户。数据保存在本地，除非你选择导出。",
        searchTitle: "自然语言搜索。无需 AI 或云服务。",
        searchDescription: "搜索在本地运行。AI 功能独立且可选。",
        agentTitle: "连接自己的 AI 助手（可选）",
        agentDescription: "通过桌面应用使用 MCP。",
        apiTitle: "使用本地 API 编写脚本",
        apiDescription: "OpenAPI 和 Postman。仅限桌面应用。",
      },
      roadmap: {
        recentDescription: "近期更新，公开开发。",
        journeyLink: "观看我们一路走来的历程",
        shippedCount: "已发布 {{count}} 项里程碑",
        shippedSummary: "已发布：搜索、MCP 助手连接和桌面本地 API。",
      },
      milestones: {
        recent: "近期发布",
        agentLabel: "AI 与助手",
        stores: {
          window: "2026 年 12 月",
          title: "Vaulted Money 已在应用商店上架",
          summary:
            "在相应商店购买 iPhone、iPad 和 Android 应用，在 Microsoft Store 获取 Windows 版，并从 Polar 下载桌面安装包。价格因国家/地区而异。",
          label: "现已推出",
        },
        search: {
          title: "自然语言搜索",
          summary:
            "日期、金额、拼写错误、最大和最小结果。搜索与 API 共用解析逻辑。建议逐项选择。",
        },
        aiHub: {
          title: "AI 中心与 MCP 助手连接",
          summary:
            "一个开关控制 AI 功能。可在桌面应用中通过 MCP 连接 Claude Code、Claude Desktop 或 Codex。",
        },
        desktopOnPolar: {
          window: "2026 年 11 月",
          title: "桌面版应用登陆 Polar",
          summary:
            "一次购买即可用于 Mac 和 Linux。私密、离线，无需许可证检查，也不检查更新。",
        },
        localApiDetails: "桌面本地 API。提供 OpenAPI 描述和 Postman 集合。",
      },
    },
  },
  nl: {
    home: {
      build: {
        tabs: {
          web: "Webapp",
          desktop: "Desktop-app (Electron)",
          android: "Android-app",
          ios: "iOS-simulator",
        },
      },
      commands: {
        source: {
          detail:
            "Voor ontwikkelaars. Vereist Git, Node en pnpm. Elk commando bouwt één platform uit dezelfde code.",
          label: "Zelf bouwen",
        },
      },
      install: {
        iosDetail:
          "Download Vaulted Money voor iPhone en iPad in de App Store.",
        androidDetail:
          "Download Vaulted Money voor Android-telefoons en -tablets via Google Play.",
      },
      stores: {
        checkoutBy: "Afrekenen via Polar",
        desktopTitle: "Desktop-app",
      },
      actions: {
        buyDesktop: "Koop de desktop-app",
      },
      hero: {
        headline: "Veilig, privé geldbeheer",
        positioning:
          "Privé en lokaal geldbeheer. Geen account. Open source. Zoeken zonder AI of cloud.",
        tryDemo: "Probeer met demodata",
        videoLabel: "Vaulted Money-film",
        videoFullscreen: "Volledig scherm",
      },
      demos: {
        title: "Zie het in actie",
        intro:
          "Korte video’s van de echte app. Er laadt niets tot je op afspelen drukt.",
        play: "Video afspelen: {{title}}",
        comingSoon: "Binnenkort",
        playlist: "Bekijk alle demo’s op YouTube",
        search: {
          title: "Zoeken",
          body: "Zoek in gewone taal. Geen AI of cloud nodig.",
        },
        ai: {
          title: "AI, jij beslist",
          body: "AI blijft uit tot jij het aanzet.",
        },
        claude: {
          title: "AI-agent ontmoet je grootboek",
          body: "Een lokale LLM helpt bij het importeren van jaren aan transacties. Een van de vele mogelijkheden met AI.",
        },
        api: {
          title: "Je grootboek, scriptbaar",
          body: "Een gedocumenteerde API op je eigen computer.",
        },
        sync: {
          title: "Eén grootboek, twee apparaten",
          body: "Neem je grootboek mee via een map die jij kiest.",
        },
        bills: {
          title: "Bonnen erin, transacties eruit",
          body: "Scan een stapel bonnen op je apparaat. Elke bon blijft eraan vast.",
        },
        statement: {
          title: "Afschriften erin, transacties eruit",
          body: "Importeer een PDF-bankafschrift, ook als het met een wachtwoord is beveiligd.",
        },
        note: {
          title: "Nu noteren, later uitzoeken",
          body: "Net betaald? Noteer het bedrag. De details kunnen wachten tot je even tijd hebt.",
        },
        siri: {
          title: "Vraag het gewoon",
          body: "Vraag het Siri op je iPhone, vul het formulier in en bewaar. Je boekhouding blijft op je apparaat.",
        },
        terminal: {
          title: "Je geld vanuit de terminal",
          body: "Korte opdrachten voor Mac, Windows en Linux. De documentatie helpt je ze te maken.",
        },
        ahead: {
          title: "Zie wat eraan komt",
          body: "De betalingen van volgende maand, met je saldo na elke betaling.",
        },
      },
      nav: {
        buy: "Kopen",
        docs: "Documentatie",
        whatsNew: "Wat is nieuw",
        build: "Bouwen",
        search: "Zoeken",
        differences: "Wat maakt het anders",
      },
      search: {
        title: "Zoeken in gewone taal",
        intro:
          "Het begrijpt datums, bedragen en typfouten. In de app staan de gevonden filters boven je resultaten en kies je suggesties één voor één.",
        languageLabel:
          "Voorbeelden om in het zoekvak van de app te typen (Engels)",
        example1: "expenses over 20 last month in groceries",
        example2: "corner roast cofee since 2020",
        example3: "largest expense 2 weeks from today",
      },
      usage: {
        ai: {
          title: "AI, als jij dat wilt",
          description:
            "AI-functies zijn optioneel. Gebruik ze op jouw manier en verbind agents via de desktopapp.",
        },
      },
      differences: {
        title: "Wat maakt het anders",
        pocketTitle: "Je telefoon voor elke dag.",
        deskTitle: "Je computer voor grote ideeën.",
        pocketDeskDescription:
          "Noteer en bekijk alles onderweg. Verbind AI-agents, draai AI op je eigen computer en schrijf scripts aan je bureau.",
        pocketDeskVideo: "Telefoon of computer, in 30 seconden",
        privateTitle: "Privacy zit in het ontwerp",
        privateDescription:
          "Geen account. Je gegevens blijven lokaal, tenzij je ze exporteert.",
        searchTitle: "Zoeken in gewone taal. Geen AI of cloud.",
        searchDescription:
          "Zoeken werkt lokaal. AI-functies staan daar los van en zijn optioneel.",
        agentTitle: "Verbind je eigen AI-agent (optioneel)",
        agentDescription: "Gebruik MCP in de desktopapp.",
        apiTitle: "Script met de Local API",
        apiDescription: "OpenAPI en Postman. Alleen desktop.",
      },
      roadmap: {
        recentDescription: "Recente updates. Open ontwikkeling.",
        journeyLink: "Bekijk de reis tot nu toe",
        shippedCount: "{{count}} mijlpalen uitgebracht",
        shippedSummary:
          "Beschikbaar: zoeken, MCP-agents en de Local API voor desktop.",
      },
      milestones: {
        recent: "Recent uitgebracht",
        agentLabel: "AI en agents",
        stores: {
          window: "December 2026",
          title: "Vaulted Money in de appstores",
          summary:
            "Koop de apps voor iPhone, iPad en Android in hun stores, de Windows-app in Microsoft Store en desktopinstallers via Polar. De prijs verschilt per land.",
          label: "Beschikbaar",
        },
        search: {
          title: "Zoeken in natuurlijke taal",
          summary:
            "Datums, bedragen, typefouten, grootste en kleinste. App en API delen de interpretatie. Kies suggesties één voor één.",
        },
        aiHub: {
          title: "AI-hub en MCP-agentverbindingen",
          summary:
            "Eén schakelaar bestuurt AI-functies. Verbind Claude Code, Claude Desktop of Codex via MCP op desktop.",
        },
        desktopOnPolar: {
          window: "November 2026",
          title: "Desktop-app op Polar",
          summary:
            "Eén aankoop geldt voor Mac en Linux. Privé en offline, zonder licentiecontrole en zonder updatecontrole.",
        },
        localApiDetails:
          "Local API voor desktop. OpenAPI-beschrijving en Postman-collectie.",
      },
    },
  },
  ta: {
    home: {
      build: {
        tabs: {
          web: "வலைச் செயலி",
          desktop: "டெஸ்க்டாப் செயலி (Electron)",
          android: "Android செயலி",
          ios: "iOS சிமுலேட்டர்",
        },
      },
      commands: {
        source: {
          detail:
            "உருவாக்குநர்களுக்கு. Git, Node, pnpm தேவை. ஒவ்வொரு கட்டளையும் ஒரே குறியீட்டிலிருந்து ஒரு தளத்தை உருவாக்கும்.",
          label: "மூலக் குறியீட்டிலிருந்து உருவாக்கு",
        },
      },
      install: {
        iosDetail:
          "iPhone மற்றும் iPad-க்கான Vaulted Money-ஐ App Store-இல் பெறுங்கள்.",
        androidDetail:
          "Android தொலைபேசிகள் மற்றும் டேப்லெட்டுகளுக்கான Vaulted Money-ஐ Google Play-இல் பெறுங்கள்.",
      },
      stores: {
        checkoutBy: "Polar மூலம் பணம் செலுத்தல்",
        desktopTitle: "டெஸ்க்டாப் செயலி",
      },
      actions: {
        buyDesktop: "டெஸ்க்டாப் செயலியை வாங்குங்கள்",
      },
      hero: {
        headline: "பாதுகாப்பான, தனிப்பட்ட பணக் கண்காணிப்பு",
        positioning:
          "தனிப்பட்ட, உள்ளூர் பணக் கணக்கு. கணக்கு தேவையில்லை. திறந்த மூலம். தேடலுக்கு AI அல்லது மேகம் தேவையில்லை.",
        tryDemo: "மாதிரி தரவுடன் முயற்சி செய்",
        videoLabel: "Vaulted Money திரைப்படம்",
        videoFullscreen: "முழுத்திரை",
      },
      demos: {
        title: "செயலில் பாருங்கள்",
        intro: "உண்மையான செயலியின் குறுங்காணொளிகள். இயக்கும் வரை எதுவும் ஏற்றப்படாது.",
        play: "காணொளியை இயக்கு: {{title}}",
        comingSoon: "விரைவில்",
        playlist: "எல்லா காணொளிகளையும் YouTube-இல் பாருங்கள்",
        search: {
          title: "தேடல்",
          body: "எளிய மொழியில் தேடுங்கள். AI அல்லது மேகம் தேவையில்லை.",
        },
        ai: {
          title: "AI, உங்கள் முடிவு",
          body: "நீங்கள் இயக்கும் வரை AI அணைந்தே இருக்கும்.",
        },
        claude: {
          title: "AI முகவர், லெட்ஜரைச் சந்தி",
          body: "உள்ளூர் LLM பல ஆண்டுப் பரிவர்த்தனைகளை இறக்குமதி செய்ய உதவுகிறது. AI தரும் பல சாத்தியங்களில் ஒன்று.",
        },
        api: {
          title: "உங்கள் லெட்ஜர், நிரலாக்கக்கூடியது",
          body: "உங்கள் கணினியிலேயே ஆவணப்படுத்தப்பட்ட API.",
        },
        sync: {
          title: "ஒரு லெட்ஜர், இரண்டு சாதனங்கள்",
          body: "நீங்கள் தேர்ந்தெடுக்கும் கோப்புறை வழியாக லெட்ஜரை எடுத்துச் செல்லுங்கள்.",
        },
        bills: {
          title: "பில்கள் உள்ளே, பரிவர்த்தனைகள் வெளியே",
          body: "உங்கள் சாதனத்திலேயே பல பில்களை ஸ்கேன் செய்யுங்கள். ஒவ்வொரு பில்லும் இணைக்கப்பட்டிருக்கும்.",
        },
        statement: {
          title: "அறிக்கைகள் உள்ளே, பரிவர்த்தனைகள் வெளியே",
          body: "கடவுச்சொல் உள்ள வங்கி அறிக்கை PDF-ஐயும் இறக்குமதி செய்யுங்கள்.",
        },
        note: {
          title: "இப்போது குறியுங்கள், பிறகு சரிசெய்யுங்கள்",
          body: "இப்போதுதான் பணம் செலுத்தினீர்களா? தொகையை மட்டும் குறியுங்கள். விவரங்களை நேரம் கிடைக்கும்போது சேர்க்கலாம்.",
        },
        siri: {
          title: "கேட்டாலே போதும்",
          body: "உங்கள் iPhone-இல் Siri-யிடம் கேளுங்கள், படிவத்தை நிரப்பிச் சேமியுங்கள். உங்கள் கணக்குகள் உங்கள் சாதனத்திலேயே இருக்கும்.",
        },
        terminal: {
          title: "டெர்மினலிலிருந்து உங்கள் பணம்",
          body: "Mac, Windows, Linux-க்கான சிறு கட்டளைகள். அவற்றை உருவாக்க ஆவணங்கள் உதவும்.",
        },
        ahead: {
          title: "வரவிருப்பதைப் பாருங்கள்",
          body: "அடுத்த மாதக் கட்டணங்கள், ஒவ்வொன்றுக்கும் பிறகு உங்கள் இருப்புடன்.",
        },
      },
      nav: {
        buy: "வாங்க",
        docs: "ஆவணங்கள்",
        whatsNew: "புதியவை",
        build: "உருவாக்கு",
        search: "தேடல்",
        differences: "இதன் வேறுபாடு",
      },
      search: {
        title: "இயல்பான மொழியில் தேடுங்கள்",
        intro:
          "தேதிகள், தொகைகள், எழுத்துப் பிழைகளைப் புரிந்துகொள்ளும். செயலியில் கண்டறிந்த வடிப்பான்கள் முடிவுகளுக்கு மேலே தெரியும்; பரிந்துரைகளை ஒவ்வொன்றாகத் தேர்ந்தெடுக்கலாம்.",
        languageLabel:
          "செயலியின் தேடல் பெட்டியில் தட்டச்சு செய்யக்கூடிய எடுத்துக்காட்டுகள் (ஆங்கிலம்)",
        example1: "expenses over 20 last month in groceries",
        example2: "corner roast cofee since 2020",
        example3: "largest expense 2 weeks from today",
      },
      usage: {
        ai: {
          title: "நீங்கள் தேர்ந்தெடுத்தால் AI",
          description:
            "AI அம்சங்கள் விருப்பமானவை. உங்கள் விருப்பப்படி பயன்படுத்துங்கள்; டெஸ்க்டாப்பில் முகவரை இணைக்கலாம்.",
        },
      },
      differences: {
        title: "இதன் வேறுபாடு",
        pocketTitle: "அன்றாடத்திற்கு கைபேசி.",
        deskTitle: "பெரிய யோசனைகளுக்கு கணினி.",
        pocketDeskDescription:
          "செல்லும் இடத்திலேயே பதிவு செய்து பாருங்கள். கணினியில் AI முகவர்களை இணைக்கலாம், உங்கள் சொந்தக் கணினியிலேயே AI-ஐ இயக்கலாம், ஸ்கிரிப்ட்களும் எழுதலாம்.",
        pocketDeskVideo: "கைபேசியா கணினியா, 30 வினாடிகளில்",
        privateTitle: "வடிவமைப்பிலேயே தனியுரிமை",
        privateDescription:
          "கணக்கு தேவையில்லை. ஏற்றுமதி செய்யாவிட்டால் தரவு உள்ளூரிலேயே இருக்கும்.",
        searchTitle: "இயல்பான தேடல். AI அல்லது மேகம் தேவையில்லை.",
        searchDescription:
          "தேடல் சாதனத்தில் இயங்கும். AI அம்சங்கள் தனியானவை, விருப்பத்திற்குரியவை.",
        agentTitle: "உங்கள் AI முகவரை இணைக்கவும் (விருப்பம்)",
        agentDescription: "டெஸ்க்டாப் பயன்பாட்டில் MCP பயன்படுத்தவும்.",
        apiTitle: "Local API மூலம் ஸ்கிரிப்ட் செய்யுங்கள்",
        apiDescription: "OpenAPI மற்றும் Postman. டெஸ்க்டாப்பில் மட்டும்.",
      },
      roadmap: {
        recentDescription: "சமீபத்திய வெளியீடுகள். திறந்த மேம்பாடு.",
        journeyLink: "இதுவரையிலான பயணத்தைப் பாருங்கள்",
        shippedCount: "வெளியிடப்பட்ட {{count}} மைல்கற்கள்",
        shippedSummary: "வெளியீடு: தேடல், MCP முகவர்கள், டெஸ்க்டாப் API.",
      },
      milestones: {
        recent: "சமீபத்திய வெளியீடு",
        agentLabel: "AI மற்றும் முகவர்கள்",
        stores: {
          window: "டிசம்பர் 2026",
          title: "ஆப் ஸ்டோர்களில் Vaulted Money",
          summary:
            "iPhone, iPad, Android செயலிகளை அவற்றின் ஸ்டோர்களிலும், Windows செயலியை Microsoft Store-லும், டெஸ்க்டாப் நிறுவிகளை Polar-லும் வாங்குங்கள். நாட்டைப் பொறுத்து விலை மாறும்.",
          label: "கிடைக்கிறது",
        },
        search: {
          title: "இயல்பான மொழித் தேடல்",
          summary:
            "தேதிகள், தொகைகள், எழுத்துப் பிழைகள், பெரியது மற்றும் சிறியது. தேடலும் API-யும் ஒரே விளக்கத்தைப் பகிர்கின்றன.",
        },
        aiHub: {
          title: "AI மையமும் MCP முகவர் இணைப்புகளும்",
          summary:
            "ஒரு சுவிட்ச் AI அம்சங்களைக் கட்டுப்படுத்தும். டெஸ்க்டாப்பில் MCP மூலம் Claude Code, Claude Desktop அல்லது Codex ஐ இணைக்கலாம்.",
        },
        desktopOnPolar: {
          window: "நவம்பர் 2026",
          title: "Polar-இல் டெஸ்க்டாப் செயலி",
          summary:
            "ஒரே கொள்முதல் Mac, Linux இரண்டுக்கும் பொருந்தும். தனிப்பட்டது, ஆஃப்லைன்; உரிம சோதனையோ புதுப்பிப்பு சோதனையோ இல்லை.",
        },
        localApiDetails:
          "டெஸ்க்டாப் Local API. OpenAPI விளக்கமும் Postman தொகுப்பும்.",
      },
    },
  },
};
