import type { AreaTranslations } from "./types";

/** Feedback by email, with GitHub as the second way. */
const words = (
  send: string,
  about: string,
  github: string,
  contact: string,
) => ({
  feedbackEmail: { send, about, github, contact },
});

export const feedbackEmailWords: AreaTranslations = {
  en: words(
    "Write an email",
    "Opens an email in your mail app. Nothing is sent until you press Send.",
    "Or report it on GitHub",
    "Email us",
  ),
  es: words(
    "Escribir un correo",
    "Abre un correo en tu aplicación de correo. No se envía nada hasta que pulses Enviar.",
    "O infórmalo en GitHub",
    "Escríbenos",
  ),
  zh: words(
    "写邮件",
    "在你的邮件应用中打开一封邮件。点击“发送”之前不会发送任何内容。",
    "或在 GitHub 上反馈",
    "给我们发邮件",
  ),
  nl: words(
    "E-mail schrijven",
    "Opent een e-mail in je mailapp. Er wordt niets verzonden tot je op Verzenden drukt.",
    "Of meld het op GitHub",
    "Mail ons",
  ),
  ta: words(
    "மின்னஞ்சல் எழுது",
    "உங்கள் அஞ்சல் செயலியில் ஒரு மின்னஞ்சலைத் திறக்கும். அனுப்பு என்பதை அழுத்தும் வரை எதுவும் அனுப்பப்படாது.",
    "அல்லது GitHub-இல் தெரிவியுங்கள்",
    "எங்களுக்கு மின்னஞ்சல் அனுப்புங்கள்",
  ),
};
