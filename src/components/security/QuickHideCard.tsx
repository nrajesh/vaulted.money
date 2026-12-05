import { useTranslation } from "react-i18next";
import { EyeOff, TriangleAlert } from "lucide-react";
import {
  SettingsGroup,
  SettingsNote,
  SettingsRow,
} from "@/components/settings/SettingsList";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IDLE_CHOICES, useQuickHide, type IdleMinutes } from "@/lib/quickHide";
import { showError, showSuccess } from "@/utils/toast";

/** Settings → Quick hide. Desktop and website; the phones have App lock. */
export const QuickHideCard = () => {
  const { t } = useTranslation();
  const {
    supported,
    hideOnBlur,
    idleMinutes,
    method,
    passkey,
    busy,
    controller,
  } = useQuickHide();

  if (!supported || !controller) return null;

  const methodText =
    method === "biometric"
      ? t("quickHide.card.methodBiometric", {
          defaultValue: "Unlocking asks for Touch ID.",
        })
      : method === "passkey"
        ? t("quickHide.card.methodPasskey", {
            defaultValue: "Unlocking asks for this device's passkey.",
          })
        : t("quickHide.card.methodClick", {
            defaultValue:
              "Unlocking is one click, so anyone at this computer can unlock it.",
          });

  return (
    <SettingsGroup
      title={t("quickHide.card.title", { defaultValue: "Quick hide" })}
      icon={EyeOff}
    >
      <SettingsRow
        title={t("quickHide.card.description", {
          defaultValue:
            "Cover the whole app with one press, for when someone walks past or you step away.",
        })}
        control={
          <Button
            variant="outline"
            className="h-auto min-h-11 whitespace-normal"
            onClick={() => controller.hide()}
          >
            <EyeOff className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("quickHide.card.hideNow", { defaultValue: "Hide now" })}
          </Button>
        }
      />

      <SettingsRow
        title={t("quickHide.card.onBlurLabel", {
          defaultValue: "Hide when this window loses focus",
        })}
        htmlFor="quick-hide-on-blur"
        control={
          <Switch
            id="quick-hide-on-blur"
            checked={hideOnBlur}
            onCheckedChange={(checked) =>
              controller.setHideOnBlur(checked === true)
            }
          />
        }
      />

      <SettingsRow
        title={t("quickHide.card.idleLabel", {
          defaultValue: "Hide after being idle for",
        })}
        htmlFor="quick-hide-idle"
        control={
          <Select
            value={String(idleMinutes)}
            onValueChange={(value) =>
              controller.setIdleMinutes(Number(value) as IdleMinutes | 0)
            }
          >
            <SelectTrigger id="quick-hide-idle" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">
                {t("quickHide.card.idleOff", { defaultValue: "Never" })}
              </SelectItem>
              {IDLE_CHOICES.map((choice) => (
                <SelectItem key={choice} value={String(choice)}>
                  {t("quickHide.card.minutes", {
                    count: choice,
                    defaultValue: "{{count}} minutes",
                  })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {passkey !== "unavailable" && (
        <SettingsRow
          title={t("quickHide.card.passkeyLabel", {
            defaultValue: "Unlock with this device's passkey",
          })}
          description={t("quickHide.card.passkeyHelp", {
            defaultValue:
              "Uses your fingerprint, face or PIN. The key stays on this device.",
          })}
          control={
            passkey === "none" ? (
              <Button
                variant="outline"
                className="h-auto min-h-11 whitespace-normal"
                disabled={busy}
                onClick={async () => {
                  const done = await controller.setUpPasskey();
                  if (done) {
                    showSuccess(
                      t("quickHide.card.passkeyReady", {
                        defaultValue: "Passkey set up.",
                      }),
                    );
                  } else {
                    showError(
                      t("quickHide.card.passkeyFailed", {
                        defaultValue: "The passkey was not set up.",
                      }),
                    );
                  }
                }}
              >
                {t("quickHide.card.passkeySetUp", {
                  defaultValue: "Set up passkey",
                })}
              </Button>
            ) : (
              <Button
                variant="outline"
                className="h-auto min-h-11 whitespace-normal"
                disabled={busy}
                onClick={async () => {
                  await controller.removePasskey();
                  showSuccess(
                    t("quickHide.card.passkeyRemoved", {
                      defaultValue: "Passkey removed.",
                    }),
                  );
                }}
              >
                {t("quickHide.card.passkeyRemove", {
                  defaultValue: "Remove passkey",
                })}
              </Button>
            )
          }
        >
          <p className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:border-amber-700/60 dark:text-amber-300">
            <TriangleAlert
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            {t("quickHide.card.passkeyWarning", {
              defaultValue: "If this passkey is lost, restore a backup.",
            })}
          </p>
        </SettingsRow>
      )}

      <SettingsNote>{methodText}</SettingsNote>
      <SettingsNote>
        {t("quickHide.card.note", {
          defaultValue:
            "It hides the screen from anyone looking at it. It does not encrypt your books.",
        })}
      </SettingsNote>
    </SettingsGroup>
  );
};
