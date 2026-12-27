import i18next from "i18next";
import { Capacitor } from "@capacitor/core";

/** Says where a phone put an exported file, in words the Files app uses. */
export const savedLocationMessage = (name: string) =>
  Capacitor.getPlatform?.() === "ios"
    ? i18next.t("exportLocation.iphone", {
        name,
        defaultValue: "Saved in Files, On My iPhone, Vaulted Money: {{name}}",
      })
    : i18next.t("exportLocation.android", {
        name,
        defaultValue: "Saved to your Documents folder: {{name}}",
      });
