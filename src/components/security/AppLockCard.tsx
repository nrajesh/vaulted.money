import { useTranslation } from "react-i18next";
import { Lock } from "lucide-react";
import {
  ThemedCard,
  ThemedCardContent,
  ThemedCardDescription,
  ThemedCardHeader,
  ThemedCardTitle,
} from "@/components/ThemedCard";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LOCK_TIMEOUT_CHOICES,
  useAppLock,
  type LockTimeoutMinutes,
} from "@/lib/appLock";
import { showError, showSuccess } from "@/utils/toast";

/**
 * Settings → App lock. Shown on iPhone and Android only; there is nothing to
 * set on web and desktop (quick hide comes later).
 */
export const AppLockCard = () => {
  const { t } = useTranslation();
  const {
    supported,
    loaded,
    enabled,
    minutes,
    hasPasscode,
    busy,
    droppedBecauseNoPasscode,
    secretsLost,
    controller,
  } = useAppLock();

  if (!supported || !controller) return null;

  const toggle = async (next: boolean) => {
    try {
      const done = await controller.setEnabled(
        next,
        next
          ? t("appLock.card.turnOnReason", {
              defaultValue: "Confirm it is you to turn on App lock",
            })
          : t("appLock.card.turnOffReason", {
              defaultValue: "Confirm it is you to turn off App lock",
            }),
      );
      if (done) {
        showSuccess(
          next
            ? t("appLock.card.turnedOn", { defaultValue: "App lock is on." })
            : t("appLock.card.turnedOff", { defaultValue: "App lock is off." }),
        );
      }
    } catch (error) {
      console.error("Changing the app lock failed", error);
      showError(
        t("appLock.lock.failed", {
          defaultValue: "Could not unlock. Try again.",
        }),
      );
    }
  };

  return (
    <ThemedCard>
      <ThemedCardHeader>
        <ThemedCardTitle className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          {t("appLock.card.title", { defaultValue: "App lock" })}
        </ThemedCardTitle>
        <ThemedCardDescription>
          {t("appLock.card.description", {
            defaultValue:
              "Ask for Face ID, a fingerprint or your phone's passcode when you open the app.",
          })}
        </ThemedCardDescription>
      </ThemedCardHeader>
      <ThemedCardContent className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="app-lock-switch" className="break-words">
            {t("appLock.card.switchLabel", { defaultValue: "Lock the app" })}
          </Label>
          <Switch
            id="app-lock-switch"
            checked={enabled}
            disabled={!loaded || busy || (!hasPasscode && !enabled)}
            onCheckedChange={(checked) => void toggle(checked === true)}
            aria-describedby={!hasPasscode ? "app-lock-hint" : undefined}
          />
        </div>

        {loaded && !hasPasscode && !enabled && (
          <p id="app-lock-hint" className="text-sm text-muted-foreground">
            {t("appLock.card.noPasscode", {
              defaultValue:
                "Set a passcode in your phone's settings to use App lock.",
            })}
          </p>
        )}

        {enabled && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Label htmlFor="app-lock-timeout" className="break-words">
              {t("appLock.card.timeoutLabel", {
                defaultValue: "Lock after being away for",
              })}
            </Label>
            <Select
              value={String(minutes)}
              onValueChange={(value) =>
                controller.setMinutes(Number(value) as LockTimeoutMinutes)
              }
            >
              <SelectTrigger id="app-lock-timeout" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LOCK_TIMEOUT_CHOICES.map((choice) => (
                  <SelectItem key={choice} value={String(choice)}>
                    {t("appLock.card.minutes", {
                      count: choice,
                      defaultValue: "{{count}} minutes",
                    })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          {t("appLock.card.note", {
            defaultValue:
              "It stops someone using your unlocked phone. It does not encrypt your books.",
          })}
        </p>

        {droppedBecauseNoPasscode && (
          <p role="status" className="text-sm font-medium">
            {t("appLock.card.droppedNoPasscode", {
              defaultValue:
                "App lock was turned off because your phone no longer has a passcode.",
            })}
          </p>
        )}
        {secretsLost && (
          <p role="status" className="text-sm font-medium">
            {t("appLock.card.secretsLost", {
              defaultValue:
                "Your phone cleared the saved secrets. Enter your AI keys, sync passphrase and backup passwords again.",
            })}
          </p>
        )}
      </ThemedCardContent>
    </ThemedCard>
  );
};
