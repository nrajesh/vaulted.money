import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Light, Auto (follow the phone) and Dark, with their labels. */
export const useThemeChoices = () => {
  const { t } = useTranslation();
  return [
    {
      value: "light",
      label: t("nav.themeMenu.light", { defaultValue: "Light" }),
      Icon: Sun,
    },
    {
      value: "system",
      label: t("nav.themeMenu.auto", { defaultValue: "Auto" }),
      Icon: Monitor,
    },
    {
      value: "dark",
      label: t("nav.themeMenu.dark", { defaultValue: "Dark" }),
      Icon: Moon,
    },
  ];
};
