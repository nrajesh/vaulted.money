import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useThemeChoices } from "./useThemeChoices";

/**
 * The theme choice for the phone's tab-bar "More" sheet (the header's More
 * menu has its own, built from menu items). Three buttons in a group, each
 * with `aria-pressed`, so a keyboard or screen reader user can tell which one
 * is on. Same words and icons as the header menu.
 */
export const ThemeChoice = ({
  theme,
  setTheme,
  className,
}: {
  /** The saved choice: light, dark or system. */
  theme?: string;
  setTheme: (theme: string) => void;
  className?: string;
}) => {
  const { t } = useTranslation();
  const choices = useThemeChoices();
  const current = theme ?? "system";
  return (
    <div
      role="group"
      aria-label={t("nav.themeMenu.title", { defaultValue: "Theme" })}
      className={cn(
        "grid grid-cols-3 gap-1 rounded-xl bg-muted p-1",
        className,
      )}
    >
      {choices.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          onClick={() => setTheme(value)}
          className={cn(
            "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
            current === value
              ? "bg-primary text-primary-foreground"
              : "text-foreground hover:bg-background/60",
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
};
