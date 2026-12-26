import { useTranslation } from "react-i18next";
import { parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { dateShortcuts } from "@/utils/dateShortcuts";
import { cn } from "@/lib/utils";

/** One tap for the days most transactions are entered for. */
export const DateShortcuts = ({
  value,
  onPick,
  className,
  earliest = "",
}: {
  value: string;
  onPick: (date: string) => void;
  className?: string;
  /** Days before this are not offered. */
  earliest?: string;
}) => {
  const { t, i18n } = useTranslation();
  const weekday = new Intl.DateTimeFormat(i18n.language, {
    weekday: "short",
    day: "numeric",
  });
  const names = {
    yesterday: t("dialogs.dateShortcuts.yesterday", {
      defaultValue: "Yesterday",
    }),
    today: t("dialogs.dateShortcuts.today", { defaultValue: "Today" }),
    tomorrow: t("dialogs.dateShortcuts.tomorrow", { defaultValue: "Tomorrow" }),
  };
  return (
    <div
      role="group"
      aria-label={t("dialogs.dateShortcuts.label", {
        defaultValue: "Quick dates",
      })}
      className={cn("flex flex-wrap gap-1.5", className)}
    >
      {dateShortcuts(new Date())
        .filter(({ date }) => date >= earliest)
        .map(({ kind, date }) => (
          <Button
            key={kind}
            type="button"
            variant={value === date ? "default" : "outline"}
            aria-pressed={value === date}
            className="h-9 rounded-full px-3"
            onClick={() => onPick(date)}
          >
            {kind === "lastFriday" || kind === "nextMonday"
              ? weekday.format(parseISO(date))
              : names[kind]}
          </Button>
        ))}
    </div>
  );
};
