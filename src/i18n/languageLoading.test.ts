import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A fresh copy of the config, as when the app starts. */
const startApp = async () => {
  vi.resetModules();
  const { default: i18n, languageReady } = await import("./config");
  await languageReady;
  return i18n;
};

const choose = (language: string) => {
  localStorage.setItem("app-enabled-languages", JSON.stringify([language]));
  localStorage.setItem("app-language", language);
};

describe("languages load when they are used", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.doUnmock("virtual:translations/nl");
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("starts in English without loading another language", async () => {
    choose("en");
    const i18n = await startApp();
    expect(i18n.t("dialogs.common.cancel")).toBe("Cancel");
    expect(i18n.hasResourceBundle("nl", "translation")).toBe(false);
  });

  it("starts in the saved language with its text ready", async () => {
    choose("nl");
    const i18n = await startApp();
    expect(i18n.t("dialogs.common.cancel")).toBe("Annuleren");
    expect(i18n.resolvedLanguage).toBe("nl");
    expect(i18n.hasResourceBundle("ta", "translation")).toBe(false);
  });

  it("has the text by the time a language change finishes", async () => {
    choose("en");
    const i18n = await startApp();
    choose("es");
    await i18n.changeLanguage("es");
    expect(i18n.t("dialogs.common.cancel")).toBe("Cancelar");
  });

  it("still starts, in English, when the language cannot be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.doMock("virtual:translations/nl", () => {
      throw new Error("offline");
    });
    choose("nl");
    const i18n = await startApp();
    expect(i18n.t("dialogs.common.cancel")).toBe("Cancel");
  });

  it("keeps a language someone added, with English filling the gaps", async () => {
    localStorage.setItem(
      "app-custom-languages",
      JSON.stringify([
        {
          code: "de",
          name: "German",
          translations: { dialogs: { common: { cancel: "Abbrechen" } } },
        },
      ]),
    );
    choose("de");
    const i18n = await startApp();
    expect(i18n.t("dialogs.common.cancel")).toBe("Abbrechen");
    expect(i18n.t("dialogs.common.continue")).toBe("Continue");
  });
});
