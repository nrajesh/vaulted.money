import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { LockCover } from "@/components/security/LockCover";
import { useQuickHide } from "@/lib/quickHide";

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

  const methodName =
    method === "biometric"
      ? t("quickHide.cover.methodBiometricName", {
          defaultValue: "Touch ID",
        })
      : t("quickHide.cover.methodPasskeyName", {
          defaultValue: "the passkey",
        });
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
          {failedToUnlock && method !== "click" && (
            <div className="max-w-xs space-y-2">
              <Button
                variant="outline"
                onClick={() => void controller.unlockWithout()}
                disabled={busy}
                className="h-auto whitespace-normal"
              >
                {t("quickHide.cover.without", {
                  method: methodName,
                  defaultValue: "Unlock without {{method}}",
                })}
              </Button>
              <p className="text-xs text-muted-foreground">
                {method === "biometric"
                  ? t("quickHide.cover.withoutNoteBiometric", {
                      defaultValue:
                        "Touch ID will ask again the next time you unlock.",
                    })
                  : t("quickHide.cover.withoutNote", {
                      method: methodName,
                      defaultValue:
                        "This turns {{method}} off for quick hide. You can set it up again in Settings.",
                    })}
              </p>
            </div>
          )}
        </LockCover>
      )}
    </>
  );
};
