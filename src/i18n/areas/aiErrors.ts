import type { AreaTranslations } from "./types";

/**
 * Why an AI provider refused a request. Machine-written for es, zh, nl and
 * ta: ask a native speaker to review.
 */
export const aiErrors: AreaTranslations = {
  en: {
    aiErrors: {
      network: "Could not reach the AI provider. Check your connection.",
      credit:
        "{{name}} refused the request: the account has no credit. Add credit with {{name}}, then try again.",
      key: "{{name}} did not accept the API key. Check it under Settings, AI provider.",
      rate: "{{name}} is getting too many requests. Wait a minute, then try again.",
      model:
        "{{name}} does not offer the chosen model. Pick another under Settings, AI provider.",
      server: "{{name}} has a problem on its side. Try again later.",
      other: "{{name}} refused the request (error {{status}}).",
      withReason: "{{advice}} Its answer: “{{reason}}”",
    },
  },
  es: {
    aiErrors: {
      network:
        "No se pudo contactar con el proveedor de IA. Comprueba tu conexión.",
      credit:
        "{{name}} rechazó la solicitud: la cuenta no tiene saldo. Añade saldo en {{name}} y vuelve a intentarlo.",
      key: "{{name}} no aceptó la clave de API. Revísala en Ajustes, proveedor de IA.",
      rate: "{{name}} está recibiendo demasiadas solicitudes. Espera un minuto y vuelve a intentarlo.",
      model:
        "{{name}} no ofrece el modelo elegido. Elige otro en Ajustes, proveedor de IA.",
      server: "{{name}} tiene un problema por su parte. Inténtalo más tarde.",
      other: "{{name}} rechazó la solicitud (error {{status}}).",
      withReason: "{{advice}} Su respuesta: “{{reason}}”",
    },
  },
  nl: {
    aiErrors: {
      network: "De AI-aanbieder is niet bereikbaar. Controleer je verbinding.",
      credit:
        "{{name}} weigerde het verzoek: het account heeft geen tegoed. Vul het tegoed aan bij {{name}} en probeer het opnieuw.",
      key: "{{name}} accepteerde de API-sleutel niet. Controleer hem bij Instellingen, AI-aanbieder.",
      rate: "{{name}} krijgt te veel verzoeken. Wacht een minuut en probeer het opnieuw.",
      model:
        "{{name}} biedt het gekozen model niet aan. Kies een ander bij Instellingen, AI-aanbieder.",
      server:
        "{{name}} heeft een probleem aan zijn kant. Probeer het later opnieuw.",
      other: "{{name}} weigerde het verzoek (fout {{status}}).",
      withReason: "{{advice}} Het antwoord: “{{reason}}”",
    },
  },
  zh: {
    aiErrors: {
      network: "无法连接 AI 服务商。请检查网络连接。",
      credit: "{{name}} 拒绝了请求：账户没有余额。请在 {{name}} 充值后再试。",
      key: "{{name}} 不接受该 API 密钥。请在“设置 > AI 服务商”中检查。",
      rate: "{{name}} 收到的请求过多。请稍等一分钟再试。",
      model: "{{name}} 不提供所选模型。请在“设置 > AI 服务商”中选择其他模型。",
      server: "{{name}} 方面出现问题。请稍后再试。",
      other: "{{name}} 拒绝了请求（错误 {{status}}）。",
      withReason: "{{advice}} 其回复：“{{reason}}”",
    },
  },
  ta: {
    aiErrors: {
      network: "AI வழங்குநரை அடைய முடியவில்லை. உங்கள் இணைப்பைச் சரிபார்க்கவும்.",
      credit:
        "{{name}} கோரிக்கையை மறுத்தது: கணக்கில் இருப்பு இல்லை. {{name}} இல் இருப்பைச் சேர்த்து மீண்டும் முயலவும்.",
      key: "{{name}} API விசையை ஏற்கவில்லை. அமைப்புகள், AI வழங்குநர் பகுதியில் சரிபார்க்கவும்.",
      rate: "{{name}} க்கு அதிக கோரிக்கைகள் வருகின்றன. ஒரு நிமிடம் காத்திருந்து மீண்டும் முயலவும்.",
      model:
        "தேர்ந்தெடுத்த மாதிரியை {{name}} வழங்கவில்லை. அமைப்புகள், AI வழங்குநர் பகுதியில் வேறொன்றைத் தேர்வுசெய்யவும்.",
      server: "{{name}} பக்கத்தில் சிக்கல் உள்ளது. பின்னர் மீண்டும் முயலவும்.",
      other: "{{name}} கோரிக்கையை மறுத்தது (பிழை {{status}}).",
      withReason: "{{advice}} அதன் பதில்: “{{reason}}”",
    },
  },
};
