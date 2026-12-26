import i18n, { type BackendModule, type Resource } from "i18next";
import { initReactI18next } from "react-i18next";
import english from "virtual:translations/en";
import type { SupportedLanguage } from "./languages";
import {
  getEnabledLanguages,
  isLanguageEnabled,
  saveEnabledLanguages,
} from "./languagePreferences";
import {
  getCustomLanguages,
  removeCustomLanguage,
  upsertCustomLanguage,
} from "./customLanguages";

type Translations = Record<string, unknown>;

/**
 * English is always there, because it fills any gap. The other built-in
 * languages are separate files, fetched when someone uses them.
 */
const languageLoaders: Record<
  string,
  () => Promise<{ default: Translations }>
> = {
  es: () => import("virtual:translations/es"),
  zh: () => import("virtual:translations/zh"),
  nl: () => import("virtual:translations/nl"),
  ta: () => import("virtual:translations/ta"),
};

/** A built-in language's own text, or undefined when it cannot be loaded. */
export const loadBuiltInTranslations = async (
  code: string,
): Promise<Translations | undefined> => {
  if (code === "en") return english;
  try {
    return (await languageLoaders[code]?.())?.default;
  } catch {
    return undefined;
  }
};

/**
 * Lets i18next fetch a language itself, so every `changeLanguage` call waits
 * for the text. If the file cannot be fetched, English shows instead.
 */
const languageFiles: BackendModule = {
  type: "backend",
  init: () => {},
  read: (language, _namespace, callback) => {
    const load = languageLoaders[language];
    if (!load) {
      callback(null, {});
      return;
    }
    load().then(
      (file) => callback(null, file.default),
      (error) => {
        console.error(`Could not load the language "${language}"`, error);
        callback(error, false);
      },
    );
  },
};

const getMergedResources = () => {
  const merged: Resource = { en: { translation: english } };
  for (const customLanguage of getCustomLanguages()) {
    merged[customLanguage.code] = {
      translation: customLanguage.translations,
    };
  }
  return merged;
};

const STORAGE_KEY = "app-language";

const getInitialLanguage = () => {
  const enabledLanguages = getEnabledLanguages();
  const savedLanguage = localStorage.getItem(STORAGE_KEY);

  if (
    savedLanguage &&
    enabledLanguages.includes(savedLanguage as SupportedLanguage)
  ) {
    return savedLanguage;
  }

  return enabledLanguages[0] ?? "en";
};

/**
 * Settles once the chosen language can be shown (at once for English), also
 * when it could not be loaded. Wait for it before the first render, or the
 * page would flash English.
 */
export const languageReady: Promise<unknown> = i18n
  .use(languageFiles)
  .use(initReactI18next)
  .init({
    resources: getMergedResources(),
    partialBundledLanguages: true,
    lng: getInitialLanguage(),
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
  })
  .catch(() => undefined);

// "languageChanged" does not fire for the initial language, so set it here.
document.documentElement.lang = i18n.language;

i18n.on("languageChanged", (language) => {
  if (!isLanguageEnabled(language)) {
    const fallbackLanguage = getEnabledLanguages()[0] ?? "en";
    if (fallbackLanguage !== language) {
      void i18n.changeLanguage(fallbackLanguage);
      return;
    }
  }
  localStorage.setItem(STORAGE_KEY, language);
  document.documentElement.lang = language;
});

export const registerCustomLanguage = (params: {
  code: string;
  name: string;
  translations: Record<string, unknown>;
}) => {
  const allLanguages = upsertCustomLanguage(params);
  const current = allLanguages.find((item) => item.code === params.code);

  i18n.addResourceBundle(
    params.code,
    "translation",
    current?.translations ?? params.translations,
    true,
    true,
  );
};

/** Drops a custom locale from storage and i18n; re-normalizes enabled language if needed. */
export const unregisterCustomLanguage = (code: string) => {
  const normalized = code.trim().toLowerCase();
  if (!removeCustomLanguage(normalized)) {
    return;
  }

  if (i18n.hasResourceBundle(normalized, "translation")) {
    i18n.removeResourceBundle(normalized, "translation");
  }

  const nextEnabled = saveEnabledLanguages(getEnabledLanguages());
  const active = i18n.resolvedLanguage;
  if (
    active === normalized ||
    (typeof active === "string" && !isLanguageEnabled(active))
  ) {
    void i18n.changeLanguage(nextEnabled[0] ?? "en");
  }
};

export default i18n;
