/** The languages the app ships. Light on purpose: the text lives elsewhere. */
export const builtInLanguageOptions = [
  {
    code: "zh",
    name: "Chinese (Mandarin)",
    nativeName: "中文",
    translationKey: "language.chinese",
  },
  {
    code: "en",
    name: "English",
    nativeName: "English",
    translationKey: "language.english",
  },
  {
    code: "es",
    name: "Spanish",
    nativeName: "Español",
    translationKey: "language.spanish",
  },
  {
    code: "nl",
    name: "Dutch",
    nativeName: "Nederlands",
    translationKey: "language.dutch",
  },
  {
    code: "ta",
    name: "Tamil",
    nativeName: "தமிழ்",
    translationKey: "language.tamil",
  },
] as const;

export const supportedLanguages = ["en", "es", "zh", "nl", "ta"] as const;
export type SupportedLanguage = string;
