import type { AreaTranslations } from "./types";

/**
 * The Terms of use page (route /terms), its footer link and its page title.
 * The structure lives in src/data/termsContent.ts.
 * Machine-written for es, zh, nl and ta: ask a native speaker to review, and
 * have a lawyer check the wording of every language.
 */
export const termsOfUse: AreaTranslations = {
  en: {
    a11y: { pageTitle: { terms: "Terms of use" } },
    layout: { footer: { termsOfUse: "Terms of use" } },
    terms: {
      page: {
        home: "Vaulted Money home",
        toggleTheme: "Toggle theme",
        openApp: "Open app",
        back: "Back",
      },
      hero: {
        eyebrow: "Terms of use",
        title: "Using Vaulted Money, in plain words",
        updated: "Last updated on {{date}}.",
      },
      summary: {
        title: "In short",
        p1: "The app is provided as it is.",
        p2: "Your records live on your own devices, so making backups is up to you.",
        p3: "Keep your passwords and passphrases safe. We cannot recover them.",
        p4: "As far as the law allows, we are not liable for lost data or lost access, or for the damage that follows.",
        p5: "Vaulted Money gives no financial, tax or legal advice.",
      },
      sections: {
        asIs: {
          title: "The app is provided as it is",
          p1: "Vaulted Money is provided “as is” and “as available”. We do not promise that it is free of errors or that it will always work without interruption.",
          p2: "We work hard to keep calculations correct, but please check figures that matter to you.",
          p3: "Features can change from one version to the next.",
        },
        backups: {
          title: "Your data and your backups",
          p1: "Your records are kept on your own devices and in the folders you choose. We hold no copy and cannot restore anything for you.",
          p2: "Making backups is your responsibility. Turn on scheduled backups, export your data now and then, and keep copies in more than one place.",
          p3: "Check from time to time that a backup can really be restored.",
          p4: "Sync and backup folders are your own storage, for example a cloud folder you chose. Their safety and availability are between you and that provider.",
        },
        access: {
          title: "Your devices, passwords and passphrases",
          p1: "You are responsible for access to your own devices, your app lock, your passwords, your backup passwords and your sync passphrase.",
          p2: "There is no account we could reset. If you lose a password or passphrase that protects a backup or sync, the data it protects may be lost for good.",
          p3: "Keep your devices updated and locked, and keep your passphrases somewhere safe.",
        },
        liability: {
          title: "Limits of our responsibility",
          p1: "As far as the law allows, Imaginest is not liable for loss or damage that comes from using the app or from not being able to use it. This covers lost or damaged data, lost access to a device or to your records, and any financial or physical harm that follows.",
          p2: "This includes harm that follows from not making effective backups, or from losing access to a device, password or passphrase.",
          p3: "None of this limits liability for intent or gross negligence, or any right you have as a consumer under mandatory law, such as Dutch and EU consumer law. Those rights stay as they are.",
        },
        advice: {
          title: "Not advice",
          p1: "Vaulted Money is a tool for keeping records. It does not give financial, tax, investment or legal advice.",
          p2: "Totals, projections, insights and AI suggestions are for information. Check them, and ask a qualified adviser before you take an important decision.",
        },
        who: {
          title: "Who we are and which law applies",
          p1: "Vaulted Money is offered by Imaginest, a sole proprietorship in the Netherlands.",
          p2: "Dutch law applies. This does not take away the mandatory consumer rights you have where you live.",
        },
      },
    },
  },
  es: {
    a11y: { pageTitle: { terms: "Términos de uso" } },
    layout: { footer: { termsOfUse: "Términos de uso" } },
    terms: {
      page: {
        home: "Inicio de Vaulted Money",
        toggleTheme: "Cambiar tema",
        openApp: "Abrir la app",
        back: "Volver",
      },
      hero: {
        eyebrow: "Términos de uso",
        title: "Cómo usar Vaulted Money, en palabras sencillas",
        updated: "Última actualización: {{date}}.",
      },
      summary: {
        title: "En resumen",
        p1: "La app se ofrece tal cual.",
        p2: "Tus registros viven en tus propios dispositivos, así que hacer copias de seguridad depende de ti.",
        p3: "Guarda bien tus contraseñas y frases de acceso. No podemos recuperarlas.",
        p4: "En la medida que permita la ley, no somos responsables de la pérdida de datos o de acceso, ni de los daños que se deriven.",
        p5: "Vaulted Money no ofrece asesoramiento financiero, fiscal ni jurídico.",
      },
      sections: {
        asIs: {
          title: "La app se ofrece tal cual",
          p1: "Vaulted Money se ofrece «tal cual» y «según disponibilidad». No prometemos que esté libre de errores ni que funcione siempre sin interrupciones.",
          p2: "Nos esforzamos por que los cálculos sean correctos, pero revisa las cifras que te importen.",
          p3: "Las funciones pueden cambiar de una versión a otra.",
        },
        backups: {
          title: "Tus datos y tus copias de seguridad",
          p1: "Tus registros se guardan en tus propios dispositivos y en las carpetas que elijas. No guardamos ninguna copia y no podemos restaurar nada por ti.",
          p2: "Hacer copias de seguridad es responsabilidad tuya. Activa las copias programadas, exporta tus datos de vez en cuando y guarda copias en más de un lugar.",
          p3: "Comprueba de vez en cuando que una copia se puede restaurar de verdad.",
          p4: "Las carpetas de sincronización y de copias son tu propio almacenamiento, por ejemplo una carpeta en la nube que hayas elegido. Su seguridad y disponibilidad dependen de ti y de ese proveedor.",
        },
        access: {
          title: "Tus dispositivos, contraseñas y frases de acceso",
          p1: "Eres responsable del acceso a tus dispositivos, del bloqueo de la app, de tus contraseñas, de las contraseñas de tus copias y de tu frase de sincronización.",
          p2: "No existe una cuenta que podamos restablecer. Si pierdes una contraseña o frase que protege una copia o la sincronización, los datos protegidos pueden perderse para siempre.",
          p3: "Mantén tus dispositivos actualizados y bloqueados, y guarda tus frases de acceso en un lugar seguro.",
        },
        liability: {
          title: "Límites de nuestra responsabilidad",
          p1: "En la medida que permita la ley, Imaginest no es responsable de las pérdidas o daños derivados de usar la app o de no poder usarla. Esto incluye datos perdidos o dañados, la pérdida de acceso a un dispositivo o a tus registros, y cualquier perjuicio económico o físico que resulte.",
          p2: "Esto incluye el perjuicio que resulte de no hacer copias de seguridad eficaces o de perder el acceso a un dispositivo, contraseña o frase de acceso.",
          p3: "Nada de esto limita la responsabilidad por dolo o negligencia grave, ni los derechos que tienes como consumidor según las normas imperativas, como la ley de consumo neerlandesa y de la UE. Esos derechos siguen intactos.",
        },
        advice: {
          title: "No es asesoramiento",
          p1: "Vaulted Money es una herramienta para llevar registros. No ofrece asesoramiento financiero, fiscal, de inversión ni jurídico.",
          p2: "Los totales, proyecciones, análisis y sugerencias de IA son informativos. Compruébalos y consulta a un asesor cualificado antes de tomar una decisión importante.",
        },
        who: {
          title: "Quiénes somos y qué ley se aplica",
          p1: "Vaulted Money lo ofrece Imaginest, una empresa unipersonal de los Países Bajos.",
          p2: "Se aplica la ley neerlandesa. Esto no te quita los derechos imperativos de consumidor que tengas donde vives.",
        },
      },
    },
  },
  zh: {
    a11y: { pageTitle: { terms: "使用条款" } },
    layout: { footer: { termsOfUse: "使用条款" } },
    terms: {
      page: {
        home: "Vaulted Money 首页",
        toggleTheme: "切换主题",
        openApp: "打开应用",
        back: "返回",
      },
      hero: {
        eyebrow: "使用条款",
        title: "用简单的话说明如何使用 Vaulted Money",
        updated: "最后更新于 {{date}}。",
      },
      summary: {
        title: "简而言之",
        p1: "本应用按“现状”提供。",
        p2: "你的记录保存在你自己的设备上，因此备份由你自己负责。",
        p3: "请妥善保管密码和口令。我们无法找回它们。",
        p4: "在法律允许的范围内，对于数据或访问权限的丢失，以及由此造成的损失，我们不承担责任。",
        p5: "Vaulted Money 不提供财务、税务或法律建议。",
      },
      sections: {
        asIs: {
          title: "按“现状”提供",
          p1: "Vaulted Money 按“现状”和“可用状态”提供。我们不保证它没有错误，也不保证它始终不中断地运行。",
          p2: "我们努力保证计算准确，但请核对对你重要的数字。",
          p3: "功能可能在不同版本之间发生变化。",
        },
        backups: {
          title: "你的数据和备份",
          p1: "你的记录保存在你自己的设备和你选择的文件夹中。我们不保留副本，也无法为你恢复任何内容。",
          p2: "备份是你自己的责任。请开启定时备份，不时导出数据，并把副本保存在不止一个地方。",
          p3: "请不时检查备份是否真的可以恢复。",
          p4: "同步和备份文件夹是你自己的存储空间，例如你选择的云端文件夹。它们的安全与可用性由你和该服务商负责。",
        },
        access: {
          title: "你的设备、密码和口令",
          p1: "你需要自行负责访问自己的设备，以及应用锁、密码、备份密码和同步口令。",
          p2: "我们没有可以重置的账户。如果你丢失了保护备份或同步的密码或口令，受其保护的数据可能永久丢失。",
          p3: "请保持设备更新并上锁，并把口令保存在安全的地方。",
        },
        liability: {
          title: "我们的责任范围",
          p1: "在法律允许的范围内，对于因使用或无法使用本应用造成的损失或损害，Imaginest 不承担责任。这包括数据丢失或损坏、失去对设备或记录的访问权限，以及由此产生的任何经济或人身损害。",
          p2: "这也包括因没有进行有效备份，或因丢失设备、密码或口令而造成的损害。",
          p3: "以上内容不限制对故意或重大过失的责任，也不影响你依强制性法律（如荷兰和欧盟消费者法）享有的消费者权利。这些权利保持不变。",
        },
        advice: {
          title: "不构成建议",
          p1: "Vaulted Money 是记录工具，不提供财务、税务、投资或法律建议。",
          p2: "合计、预测、洞察和 AI 建议仅供参考。请自行核实，并在做出重要决定前咨询合格的专业人士。",
        },
        who: {
          title: "我们是谁，适用哪国法律",
          p1: "Vaulted Money 由 Imaginest 提供，这是一家位于荷兰的个体经营企业。",
          p2: "适用荷兰法律。这不会剥夺你在居住地享有的强制性消费者权利。",
        },
      },
    },
  },
  nl: {
    a11y: { pageTitle: { terms: "Gebruiksvoorwaarden" } },
    layout: { footer: { termsOfUse: "Gebruiksvoorwaarden" } },
    terms: {
      page: {
        home: "Vaulted Money startpagina",
        toggleTheme: "Thema wisselen",
        openApp: "App openen",
        back: "Terug",
      },
      hero: {
        eyebrow: "Gebruiksvoorwaarden",
        title: "Vaulted Money gebruiken, in gewone woorden",
        updated: "Laatst bijgewerkt op {{date}}.",
      },
      summary: {
        title: "Kort gezegd",
        p1: "De app wordt geleverd zoals hij is.",
        p2: "Je gegevens staan op je eigen apparaten, dus back-ups maken is aan jou.",
        p3: "Bewaar je wachtwoorden en wachtzinnen goed. Wij kunnen ze niet herstellen.",
        p4: "Voor zover de wet het toestaat zijn wij niet aansprakelijk voor verlies van gegevens of toegang, of voor de schade die daaruit volgt.",
        p5: "Vaulted Money geeft geen financieel, fiscaal of juridisch advies.",
      },
      sections: {
        asIs: {
          title: "De app wordt geleverd zoals hij is",
          p1: "Vaulted Money wordt geleverd “zoals het is” en “zoals beschikbaar”. Wij beloven niet dat de app foutloos is of altijd zonder onderbreking werkt.",
          p2: "We doen ons best om berekeningen kloppend te houden, maar controleer cijfers die voor jou belangrijk zijn.",
          p3: "Functies kunnen van versie tot versie veranderen.",
        },
        backups: {
          title: "Je gegevens en je back-ups",
          p1: "Je gegevens staan op je eigen apparaten en in de mappen die je kiest. Wij bewaren geen kopie en kunnen niets voor je terugzetten.",
          p2: "Back-ups maken is je eigen verantwoordelijkheid. Zet geplande back-ups aan, exporteer je gegevens af en toe en bewaar kopieën op meer dan één plek.",
          p3: "Controleer af en toe of een back-up echt kan worden teruggezet.",
          p4: "Synchronisatie- en back-upmappen zijn je eigen opslag, bijvoorbeeld een cloudmap die je zelf koos. De veiligheid en beschikbaarheid daarvan is een zaak tussen jou en die aanbieder.",
        },
        access: {
          title: "Je apparaten, wachtwoorden en wachtzinnen",
          p1: "Jij bent verantwoordelijk voor de toegang tot je eigen apparaten, je app-vergrendeling, je wachtwoorden, je back-upwachtwoorden en je synchronisatiewachtzin.",
          p2: "Er is geen account dat wij kunnen resetten. Verlies je een wachtwoord of wachtzin die een back-up of synchronisatie beschermt, dan kunnen de beschermde gegevens voorgoed verloren zijn.",
          p3: "Houd je apparaten bijgewerkt en vergrendeld en bewaar je wachtzinnen op een veilige plek.",
        },
        liability: {
          title: "Grenzen aan onze verantwoordelijkheid",
          p1: "Voor zover de wet het toestaat is Imaginest niet aansprakelijk voor verlies of schade door het gebruik van de app of doordat je de app niet kunt gebruiken. Dit geldt ook voor verloren of beschadigde gegevens, verlies van toegang tot een apparaat of je gegevens, en elke financiële of lichamelijke schade die daaruit volgt.",
          p2: "Dit geldt ook voor schade doordat je geen goede back-ups hebt gemaakt, of doordat je de toegang tot een apparaat, wachtwoord of wachtzin kwijt bent.",
          p3: "Niets hiervan beperkt de aansprakelijkheid voor opzet of bewuste roekeloosheid, of rechten die je als consument hebt op grond van dwingend recht, zoals het Nederlandse en Europese consumentenrecht. Die rechten blijven gelden.",
        },
        advice: {
          title: "Geen advies",
          p1: "Vaulted Money is een hulpmiddel om gegevens bij te houden. De app geeft geen financieel, fiscaal, beleggings- of juridisch advies.",
          p2: "Totalen, prognoses, inzichten en AI-suggesties zijn ter informatie. Controleer ze en vraag een erkend adviseur voordat je een belangrijke beslissing neemt.",
        },
        who: {
          title: "Wie wij zijn en welk recht geldt",
          p1: "Vaulted Money wordt aangeboden door Imaginest, een eenmanszaak in Nederland.",
          p2: "Nederlands recht is van toepassing. Dit neemt de dwingende consumentenrechten die je hebt in het land waar je woont niet weg.",
        },
      },
    },
  },
  ta: {
    a11y: { pageTitle: { terms: "பயன்பாட்டு விதிமுறைகள்" } },
    layout: { footer: { termsOfUse: "பயன்பாட்டு விதிமுறைகள்" } },
    terms: {
      page: {
        home: "Vaulted Money முகப்பு",
        toggleTheme: "தீமை மாற்று",
        openApp: "ஆப்பைத் திற",
        back: "பின்செல்",
      },
      hero: {
        eyebrow: "பயன்பாட்டு விதிமுறைகள்",
        title: "Vaulted Money-ஐ எளிய சொற்களில் பயன்படுத்துவது",
        updated: "கடைசியாகப் புதுப்பிக்கப்பட்டது: {{date}}.",
      },
      summary: {
        title: "சுருக்கமாக",
        p1: "இந்த ஆப் உள்ளபடியே வழங்கப்படுகிறது.",
        p2: "உங்கள் பதிவுகள் உங்கள் சொந்தச் சாதனங்களில் இருப்பதால், காப்புப்பிரதி எடுப்பது உங்கள் பொறுப்பு.",
        p3: "உங்கள் கடவுச்சொற்களையும் கடவுச்சொற்றொடர்களையும் பத்திரமாக வைத்திருங்கள். அவற்றை எங்களால் மீட்க முடியாது.",
        p4: "சட்டம் அனுமதிக்கும் அளவுக்கு, தரவு அல்லது அணுகல் இழப்புக்கும் அதனால் ஏற்படும் சேதத்துக்கும் நாங்கள் பொறுப்பல்ல.",
        p5: "Vaulted Money நிதி, வரி அல்லது சட்ட ஆலோசனை வழங்குவதில்லை.",
      },
      sections: {
        asIs: {
          title: "இந்த ஆப் உள்ளபடியே வழங்கப்படுகிறது",
          p1: "Vaulted Money “உள்ளபடியே” மற்றும் “கிடைக்கும் நிலையில்” வழங்கப்படுகிறது. இது பிழையற்றது என்றோ எப்போதும் தடையின்றி இயங்கும் என்றோ நாங்கள் உறுதி அளிக்கவில்லை.",
          p2: "கணக்கீடுகள் சரியாக இருக்க நாங்கள் முயல்கிறோம், ஆனால் உங்களுக்கு முக்கியமான எண்களைச் சரிபார்த்துக்கொள்ளுங்கள்.",
          p3: "அம்சங்கள் ஒரு பதிப்பிலிருந்து அடுத்ததுக்கு மாறக்கூடும்.",
        },
        backups: {
          title: "உங்கள் தரவும் காப்புப்பிரதிகளும்",
          p1: "உங்கள் பதிவுகள் உங்கள் சொந்தச் சாதனங்களிலும் நீங்கள் தேர்ந்தெடுக்கும் கோப்புறைகளிலும் சேமிக்கப்படுகின்றன. எங்களிடம் நகல் எதுவும் இல்லை; உங்களுக்காக எதையும் மீட்டெடுக்க எங்களால் முடியாது.",
          p2: "காப்புப்பிரதி எடுப்பது உங்கள் பொறுப்பு. திட்டமிட்ட காப்புப்பிரதிகளை இயக்கி, அவ்வப்போது தரவை ஏற்றுமதி செய்து, நகல்களை ஒன்றுக்கு மேற்பட்ட இடங்களில் வைத்திருங்கள்.",
          p3: "ஒரு காப்புப்பிரதியை உண்மையிலேயே மீட்டெடுக்க முடியுமா என்று அவ்வப்போது சரிபாருங்கள்.",
          p4: "ஒத்திசைவு மற்றும் காப்புப்பிரதிக் கோப்புறைகள் உங்கள் சொந்தச் சேமிப்பகம், எடுத்துக்காட்டாக நீங்கள் தேர்ந்தெடுத்த கிளவுட் கோப்புறை. அவற்றின் பாதுகாப்பும் கிடைப்பும் உங்களுக்கும் அந்த வழங்குநருக்கும் இடையிலான விஷயம்.",
        },
        access: {
          title: "உங்கள் சாதனங்கள், கடவுச்சொற்கள், கடவுச்சொற்றொடர்கள்",
          p1: "உங்கள் சாதனங்கள், ஆப் பூட்டு, கடவுச்சொற்கள், காப்புப்பிரதிக் கடவுச்சொற்கள், ஒத்திசைவுக் கடவுச்சொற்றொடர் ஆகியவற்றுக்கான அணுகலுக்கு நீங்களே பொறுப்பு.",
          p2: "நாங்கள் மீட்டமைக்கக்கூடிய கணக்கு எதுவும் இல்லை. காப்புப்பிரதியையோ ஒத்திசைவையோ பாதுகாக்கும் கடவுச்சொல்லையோ கடவுச்சொற்றொடரையோ இழந்தால், அது பாதுகாக்கும் தரவு என்றென்றைக்குமாக இழக்கப்படலாம்.",
          p3: "உங்கள் சாதனங்களைப் புதுப்பித்தும் பூட்டியும் வைத்து, கடவுச்சொற்றொடர்களைப் பாதுகாப்பான இடத்தில் வையுங்கள்.",
        },
        liability: {
          title: "எங்கள் பொறுப்பின் எல்லைகள்",
          p1: "சட்டம் அனுமதிக்கும் அளவுக்கு, ஆப்பைப் பயன்படுத்துவதாலோ பயன்படுத்த முடியாததாலோ ஏற்படும் இழப்பு அல்லது சேதத்துக்கு Imaginest பொறுப்பல்ல. இழந்த அல்லது சேதமடைந்த தரவு, சாதனம் அல்லது பதிவுகளுக்கான அணுகல் இழப்பு, அதனால் ஏற்படும் நிதி அல்லது உடல் ரீதியான பாதிப்பு ஆகியவை இதில் அடங்கும்.",
          p2: "பயனுள்ள காப்புப்பிரதிகள் எடுக்காததாலோ சாதனம், கடவுச்சொல் அல்லது கடவுச்சொற்றொடருக்கான அணுகலை இழந்ததாலோ ஏற்படும் பாதிப்பும் இதில் அடங்கும்.",
          p3: "இவை எதுவும் வேண்டுமென்றே செய்த செயலுக்கோ கடுமையான அலட்சியத்துக்கோ உள்ள பொறுப்பையும், டச்சு மற்றும் ஐரோப்பிய ஒன்றிய நுகர்வோர் சட்டம் போன்ற கட்டாயச் சட்டத்தின் கீழ் நுகர்வோராக உங்களுக்கு உள்ள உரிமைகளையும் கட்டுப்படுத்தாது. அந்த உரிமைகள் அப்படியே இருக்கும்.",
        },
        advice: {
          title: "ஆலோசனை அல்ல",
          p1: "Vaulted Money பதிவுகளை வைத்திருப்பதற்கான ஒரு கருவி. இது நிதி, வரி, முதலீடு அல்லது சட்ட ஆலோசனை வழங்காது.",
          p2: "மொத்தங்கள், கணிப்புகள், நுண்ணறிவுகள், AI பரிந்துரைகள் தகவலுக்காக மட்டுமே. அவற்றைச் சரிபார்த்து, முக்கிய முடிவு எடுக்கும் முன் தகுதிவாய்ந்த ஆலோசகரிடம் கேளுங்கள்.",
        },
        who: {
          title: "நாங்கள் யார், எந்தச் சட்டம் பொருந்தும்",
          p1: "Vaulted Money-ஐ நெதர்லாந்தில் உள்ள தனியொருவர் நிறுவனமான Imaginest வழங்குகிறது.",
          p2: "டச்சுச் சட்டம் பொருந்தும். நீங்கள் வசிக்கும் இடத்தில் உங்களுக்கு உள்ள கட்டாய நுகர்வோர் உரிமைகளை இது பறிக்காது.",
        },
      },
    },
  },
};
