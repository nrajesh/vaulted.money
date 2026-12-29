import { useTranslation } from "react-i18next";
import { Calculator } from "lucide-react";
import { SettingsGroup, SettingsRow } from "@/components/settings/SettingsList";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCurrency } from "@/contexts/CurrencyContext";
import {
  DECIMAL_CHOICES,
  amountDecimals,
  setAmountPreferences,
  useAmountPreferences,
} from "@/hooks/useAmountPreferences";
import {
  decimalMark,
  pasteAmount,
  typeAmount,
  workOut,
  writeAmount,
  type EntryRules,
} from "@/utils/amountEntry";

/** Settings → Typing amounts: how the digits of an amount are read. */
export const AmountEntryCard = () => {
  const { t } = useTranslation();
  const { selectedCurrency, formatCurrency } = useCurrency();
  const preferences = useAmountPreferences();
  const rules: EntryRules = {
    mark: decimalMark(),
    decimals: amountDecimals(selectedCurrency, preferences),
    fill: preferences.fillDecimals,
  };
  // Worked out by the same code as every amount box, so they cannot differ.
  const result = (text: string) =>
    formatCurrency(workOut(text, rules).value ?? 0, selectedCurrency);
  const pasted = writeAmount(1234.5, { ...rules, fill: true });
  const examples = [
    ...["5", "1234"].map((text) => ({
      did: t("amountEntry.exampleType", {
        text,
        defaultValue: "Type {{text}}",
      }),
      got: result(typeAmount(text, rules)),
    })),
    {
      did: t("amountEntry.examplePaste", {
        text: pasted,
        defaultValue: "Paste {{text}}",
      }),
      got: result(pasteAmount(pasted, rules)),
    },
  ];

  return (
    <SettingsGroup
      title={t("amountEntry.title", { defaultValue: "Typing amounts" })}
      icon={Calculator}
    >
      <SettingsRow
        title={t("amountEntry.fill", {
          defaultValue: "Fill in the decimals for me",
        })}
        htmlFor="amount-fill-decimals"
        control={
          <Switch
            id="amount-fill-decimals"
            checked={preferences.fillDecimals}
            onCheckedChange={(checked) =>
              setAmountPreferences({ fillDecimals: checked === true })
            }
          />
        }
      >
        <dl className="divide-y divide-border rounded-md bg-muted/50 px-3 text-sm tabular-nums">
          {examples.map(({ did, got }) => (
            <div
              key={did}
              className="flex flex-wrap items-center justify-between gap-x-4 py-2"
            >
              <dt className="text-muted-foreground">{did}</dt>
              <dd className="font-medium">{got}</dd>
            </div>
          ))}
        </dl>
      </SettingsRow>
      <SettingsRow
        title={t("amountEntry.decimals", { defaultValue: "Decimals" })}
        description={t("amountEntry.decimalsHelp", {
          defaultValue:
            "Automatic follows the currency: 2 for euro, 0 for yen, 3 for Kuwaiti dinar. A currency never gets fewer than it needs.",
        })}
        htmlFor="amount-decimals"
        control={({ descriptionId }) => (
          <Select
            value={String(preferences.decimals ?? "auto")}
            onValueChange={(value) =>
              setAmountPreferences({
                decimals:
                  DECIMAL_CHOICES.find((each) => String(each) === value) ??
                  null,
              })
            }
          >
            <SelectTrigger
              id="amount-decimals"
              aria-describedby={descriptionId}
              className="w-40"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">
                {t("amountEntry.automatic", { defaultValue: "Automatic" })}
              </SelectItem>
              {DECIMAL_CHOICES.map((choice) => (
                <SelectItem key={choice} value={String(choice)}>
                  {choice}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </SettingsGroup>
  );
};
