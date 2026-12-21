import { useTranslation } from "react-i18next";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

/** "Transfer between my accounts": shown when the payee is named like an account. */
export const TransferChoiceSwitch = ({
  checked,
  onChange,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}) => {
  const { t } = useTranslation();
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <Switch
        id="transfer-choice"
        checked={checked}
        onCheckedChange={onChange}
        className="mt-0.5"
      />
      <div className="min-w-0 flex-1">
        <label
          htmlFor="transfer-choice"
          className="block break-words text-sm font-medium"
        >
          {t("transferChoice.label", {
            defaultValue: "Transfer between my accounts",
          })}
        </label>
        <p className="break-words text-xs text-muted-foreground">
          {checked
            ? t("transferChoice.on", {
                defaultValue: "Posted to both accounts as a transfer.",
              })
            : t("transferChoice.off", {
                defaultValue:
                  "Saved as a normal payment to the payee, with its own category.",
              })}
        </p>
      </div>
    </div>
  );
};
