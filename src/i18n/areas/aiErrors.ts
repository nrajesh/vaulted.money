import type { AreaTranslations } from "./types";

/**
 * Why an AI provider refused a request, kept short. Machine-written for es,
 * zh, nl and ta: ask a native speaker to review.
 */
export const aiErrors: AreaTranslations = {
  en: {
    aiErrors: {
      network: "No connection to the AI provider.",
      credit: "No credit left with {{name}}. Top up and try again.",
      key: "{{name}} rejected the API key.",
      rate: "{{name}} is busy. Try again in a minute.",
      model: "{{name}} does not offer the chosen model.",
      server: "{{name}} is having problems. Try again later.",
      other: "{{name}} error: {{reason}}",
    },
  },
  es: {
    aiErrors: {
      network: "Sin conexión con el proveedor de IA.",
      credit: "No queda saldo en {{name}}. Recarga y vuelve a intentarlo.",
      key: "{{name}} rechazó la clave de API.",
      rate: "{{name}} está ocupado. Inténtalo en un minuto.",
      model: "{{name}} no ofrece el modelo elegido.",
      server: "{{name}} tiene problemas. Inténtalo más tarde.",
      other: "Error de {{name}}: {{reason}}",
    },
  },
  nl: {
    aiErrors: {
      network: "Geen verbinding met de AI-aanbieder.",
      credit: "Geen tegoed meer bij {{name}}. Vul aan en probeer opnieuw.",
      key: "{{name}} weigerde de API-sleutel.",
      rate: "{{name}} is druk. Probeer het over een minuut.",
      model: "{{name}} biedt het gekozen model niet aan.",
      server: "{{name}} heeft problemen. Probeer het later.",
      other: "Fout van {{name}}: {{reason}}",
    },
  },
  zh: {
    aiErrors: {
      network: "无法连接 AI 服务商。",
      credit: "{{name}} 余额不足。请充值后再试。",
      key: "{{name}} 拒绝了 API 密钥。",
      rate: "{{name}} 繁忙。请一分钟后再试。",
      model: "{{name}} 不提供所选模型。",
      server: "{{name}} 出现问题。请稍后再试。",
      other: "{{name}} 错误：{{reason}}",
    },
  },
  ta: {
    aiErrors: {
      network: "AI வழங்குநருடன் இணைப்பு இல்லை.",
      credit: "{{name}} இல் இருப்பு இல்லை. நிரப்பி மீண்டும் முயலவும்.",
      key: "{{name}} API விசையை மறுத்தது.",
      rate: "{{name}} பிஸியாக உள்ளது. ஒரு நிமிடத்தில் முயலவும்.",
      model: "தேர்ந்தெடுத்த மாதிரியை {{name}} வழங்கவில்லை.",
      server: "{{name}} இல் சிக்கல் உள்ளது. பின்னர் முயலவும்.",
      other: "{{name}} பிழை: {{reason}}",
    },
  },
};
