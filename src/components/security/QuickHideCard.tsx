import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, EyeOff } from "lucide-react";
import {
  ThemedCard,
  ThemedCardContent,
  ThemedCardDescription,
  ThemedCardHeader,
  ThemedCardTitle,
} from "@/components/ThemedCard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  // The recovery code is held here only until the person has seen it.
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);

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
    <ThemedCard>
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
      <ThemedCardContent className="space-y-4">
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
            {passkey === "none" ? (
              <Button
                variant="outline"
                className="h-auto whitespace-normal"
                disabled={busy}
                onClick={async () => {
                  const code = await controller.setUpPasskey();
                  if (code) {
                    setRecoveryCode(code);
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

        {passkey === "set" && (
          <p className="text-sm text-muted-foreground">
            {t("quickHide.card.recoveryHint", {
              defaultValue:
                "If the passkey stops working, the recovery code you saved is the only way past it.",
            })}
          </p>
        )}

        <p className="text-sm text-muted-foreground">{methodText}</p>
        <p className="text-sm text-muted-foreground">
          {t("quickHide.card.note", {
            defaultValue:
              "It hides the screen from anyone looking at it. It does not encrypt your books.",
          })}
        </p>
      </ThemedCardContent>
      <Dialog
        open={recoveryCode !== null}
        onOpenChange={(open) => {
          if (!open) setRecoveryCode(null);
        }}
      >
        <DialogContent
          // Closing by a stray click would lose the only copy of the code.
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>
              {t("quickHide.card.recoveryTitle", {
                defaultValue: "Save your recovery code",
              })}
            </DialogTitle>
            <DialogDescription>
              {t("quickHide.card.recoveryBody", {
                defaultValue:
                  "If this device's passkey stops working, this code unlocks quick hide. It is shown once. Write it down or keep it in a password manager.",
              })}
            </DialogDescription>
          </DialogHeader>
          <p
            data-selectable-text
            className="select-all break-all rounded-md bg-muted p-3 text-center font-mono text-lg"
          >
            {recoveryCode}
          </p>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              className="h-auto whitespace-normal"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(recoveryCode ?? "");
                  showSuccess(
                    t("quickHide.card.recoveryCopied", {
                      defaultValue: "Code copied.",
                    }),
                  );
                } catch {
                  showError(
                    t("quickHide.card.recoveryCopyFailed", {
                      defaultValue: "Could not copy. Select the code instead.",
                    }),
                  );
                }
              }}
            >
              <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("quickHide.card.recoveryCopy", {
                defaultValue: "Copy code",
              })}
            </Button>
            <Button
              className="h-auto whitespace-normal"
              onClick={() => setRecoveryCode(null)}
            >
              {t("quickHide.card.recoverySaved", {
                defaultValue: "I have saved it",
              })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ThemedCard>
  );
};
