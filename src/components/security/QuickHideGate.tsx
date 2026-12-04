import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LockCover } from "@/components/security/LockCover";
import { useQuickHide, type QuickHideController } from "@/lib/quickHide";
import { showSuccess } from "@/utils/toast";

/**
 * Shown on the cover when the website passkey did not work. The browser cannot
 * tell a cancelled prompt from a deleted passkey, so the only way past is the
 * recovery code made when the passkey was set up.
 */
const RecoveryCodeForm = ({
  controller,
  busy,
}: {
  controller: QuickHideController;
  busy: boolean;
}) => {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return;
    const ok = await controller.unlockWithRecoveryCode(code);
    if (ok) {
      showSuccess(
        t("quickHide.cover.recoveryDone", {
          defaultValue: "Passkey turned off. Set it up again in Settings.",
        }),
      );
    } else {
      setWrong(true);
    }
  };

  return (
    <form onSubmit={submit} className="w-full max-w-xs space-y-2 text-left">
      <label htmlFor="quick-hide-recovery" className="block text-sm">
        {t("quickHide.cover.recoveryHelp", {
          defaultValue:
            "The passkey did not work. Enter the recovery code you saved when you set it up.",
        })}
      </label>
      <Input
        id="quick-hide-recovery"
        value={code}
        onChange={(event) => {
          setCode(event.target.value);
          setWrong(false);
        }}
        placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="font-mono"
        aria-invalid={wrong}
        aria-describedby={wrong ? "quick-hide-recovery-error" : undefined}
      />
      {wrong && (
        <p
          id="quick-hide-recovery-error"
          role="alert"
          className="text-sm text-destructive"
        >
          {t("quickHide.cover.recoveryWrong", {
            defaultValue: "That code does not match. Check it and try again.",
          })}
        </p>
      )}
      <Button
        type="submit"
        variant="outline"
        disabled={busy}
        className="h-auto w-full whitespace-normal"
      >
        {t("quickHide.cover.recoveryUnlock", {
          defaultValue: "Unlock with recovery code",
        })}
      </Button>
      <p className="text-xs text-muted-foreground">
        {t("quickHide.cover.recoveryNote", {
          defaultValue:
            "This turns the passkey off for quick hide. No code? Open the site in a private window and restore a backup.",
        })}
      </p>
    </form>
  );
};

/**
 * Covers the whole app while quick hide is on (desktop and website).
 *
 * The app underneath stays mounted, so scheduled backups, the Local API and a
 * half-filled form carry on, but it is hidden and inert. Unlike the phone
 * lock, nothing asks by itself: the unlock prompt appears only when the
 * person presses Unlock, so a Touch ID sheet never pops up over a background
 * window and a browser never refuses a passkey prompt for lack of a click.
 */
export const QuickHideGate = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();
  const { supported, hidden, busy, failedToUnlock, method, controller } =
    useQuickHide();

  if (!supported || !controller) return <>{children}</>;

  const body = failedToUnlock
    ? t("quickHide.cover.failed", {
        defaultValue: "Could not unlock. Try again.",
      })
    : method === "biometric"
      ? t("quickHide.cover.bodyBiometric", {
          defaultValue: "Use Touch ID to show your books again.",
        })
      : method === "passkey"
        ? t("quickHide.cover.bodyPasskey", {
            defaultValue: "Use this device's passkey to show your books again.",
          })
        : t("quickHide.cover.bodyClick", {
            defaultValue: "Unlock to show your books again.",
          });

  return (
    <>
      <div inert={hidden} style={hidden ? { visibility: "hidden" } : undefined}>
        {children}
      </div>
      {hidden && (
        <LockCover
          title={t("quickHide.cover.title", {
            defaultValue: "Vaulted Money is hidden",
          })}
          body={body}
          unlockLabel={t("quickHide.cover.unlock", {
            defaultValue: "Unlock",
          })}
          onUnlock={() => void controller.unlock()}
          busy={busy}
        >
          {failedToUnlock && method === "passkey" && (
            <RecoveryCodeForm controller={controller} busy={busy} />
          )}
          {failedToUnlock && method === "biometric" && (
            <div className="max-w-xs space-y-2">
              <Button
                variant="outline"
                onClick={() => void controller.unlockWithout()}
                disabled={busy}
                className="h-auto whitespace-normal"
              >
                {t("quickHide.cover.without", {
                  defaultValue: "Unlock without Touch ID",
                })}
              </Button>
              <p className="text-xs text-muted-foreground">
                {t("quickHide.cover.withoutNoteBiometric", {
                  defaultValue:
                    "Touch ID will ask again the next time you unlock.",
                })}
              </p>
            </div>
          )}
        </LockCover>
      )}
    </>
  );
};
