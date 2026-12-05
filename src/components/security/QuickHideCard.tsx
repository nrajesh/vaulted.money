import { useTranslation } from "react-i18next";
import { EyeOff, TriangleAlert } from "lucide-react";
import {
  ThemedCard,
  ThemedCardContent,
  ThemedCardDescription,
  ThemedCardHeader,
  ThemedCardTitle,
} from "@/components/ThemedCard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
    <ThemedCard className="md:col-span-2 lg:col-span-3">
      <ThemedCardHeader>
        <ThemedCardTitle className="flex items-center gap-2">
          <EyeOff
            className="h-5 w-5 text-muted-foreground"
            aria-hidden="true"
          />
          {t("quickHide.card.title", { defaultValue: "Quick hide" })}
        </ThemedCardTitle>
        <ThemedCardDescription>
          {t("quickHide.card.description", {
            defaultValue:
              "Cover the whole app with one press, for when someone walks past or you step away.",
          })}
        </ThemedCardDescription>
      </ThemedCardHeader>
      {/* Two columns from the medium width up, so the card is wide and short
          instead of tall and narrow: the choices on the left, the passkey and
          what unlocking asks for on the right. */}
      <ThemedCardContent className="grid gap-x-10 gap-y-4 md:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <Button
            variant="outline"
            className="h-auto whitespace-normal"
            onClick={() => controller.hide()}
          >
            <EyeOff className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("quickHide.card.hideNow", { defaultValue: "Hide now" })}
          </Button>

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="quick-hide-on-blur" className="break-words">
              {t("quickHide.card.onBlurLabel", {
                defaultValue: "Hide when this window loses focus",
              })}
            </Label>
            <Switch
              id="quick-hide-on-blur"
              checked={hideOnBlur}
              onCheckedChange={(checked) =>
                controller.setHideOnBlur(checked === true)
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Label htmlFor="quick-hide-idle" className="break-words">
              {t("quickHide.card.idleLabel", {
                defaultValue: "Hide after being idle for",
              })}
            </Label>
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
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          {passkey !== "unavailable" && (
            <div className="space-y-2">
              <p className="text-sm font-medium">
                {t("quickHide.card.passkeyLabel", {
                  defaultValue: "Unlock with this device's passkey",
                })}
              </p>
              <p className="text-sm text-muted-foreground">
                {t("quickHide.card.passkeyHelp", {
                  defaultValue:
                    "Uses your fingerprint, face or PIN. The key stays on this device.",
                })}
              </p>
              <p className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:border-amber-700/60 dark:text-amber-300">
                <TriangleAlert
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                {t("quickHide.card.passkeyWarning", {
                  defaultValue: "If this passkey is lost, restore a backup.",
                })}
              </p>
              {passkey === "none" ? (
                <Button
                  variant="outline"
                  className="h-auto whitespace-normal"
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
                  className="h-auto whitespace-normal"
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
              )}
            </div>
          )}

          <p className="text-sm text-muted-foreground">{methodText}</p>
          <p className="text-sm text-muted-foreground">
            {t("quickHide.card.note", {
              defaultValue:
                "It hides the screen from anyone looking at it. It does not encrypt your books.",
            })}
          </p>
        </div>
      </ThemedCardContent>
    </ThemedCard>
  );
};
