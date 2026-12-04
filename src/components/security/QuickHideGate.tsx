import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { LockCover } from "@/components/security/LockCover";
import { useDataProvider } from "@/context/DataProviderContext";
import { useQuickHide } from "@/lib/quickHide";
import { eraseThisBrowser } from "@/lib/quickHideReset";

/**
 * Shown on the cover when the website passkey did not work. There is no
 * button that skips the passkey (the browser cannot tell a cancelled prompt
 * from a deleted passkey, so it would let anyone at the screen in). The person
 * can try again, or erase this browser's data and start fresh, then restore a
 * backup. Erasing asks twice.
 */
const PasskeyFailedOptions = ({ busy }: { busy: boolean }) => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();
  const [confirming, setConfirming] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [failed, setFailed] = useState(false);

  const erase = async () => {
    setErasing(true);
    setFailed(false);
    try {
      await eraseThisBrowser(dataProvider);
    } catch (error) {
      console.error("Erasing this browser failed", error);
      setFailed(true);
      setErasing(false);
    }
  };

  return (
    <div className="max-w-xs space-y-3">
      <p className="text-sm text-muted-foreground">
        {t("quickHide.cover.passkeyFailedHelp", {
          defaultValue:
            "The passkey did not work. Try again, or erase this browser's data and start fresh.",
        })}
      </p>
      {!confirming ? (
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => setConfirming(true)}
          className="h-auto whitespace-normal"
        >
          {t("quickHide.cover.erase", {
            defaultValue: "Erase and start fresh",
          })}
        </Button>
      ) : (
        <div
          role="alert"
          className="space-y-2 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-500 dark:bg-red-950/40 dark:text-red-200"
        >
          <p>
            {t("quickHide.cover.eraseConfirm", {
              defaultValue:
                "This deletes every book in this browser and cannot be undone. You can restore a backup afterwards.",
            })}
          </p>
          {failed && (
            <p>
              {t("quickHide.cover.eraseFailed", {
                defaultValue: "Could not erase. Try again.",
              })}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="destructive"
              disabled={erasing}
              onClick={() => void erase()}
              className="h-auto whitespace-normal"
            >
              {t("quickHide.cover.eraseYes", {
                defaultValue: "Yes, erase everything",
              })}
            </Button>
            <Button
              variant="outline"
              disabled={erasing}
              onClick={() => setConfirming(false)}
              className="h-auto whitespace-normal"
            >
              {t("quickHide.cover.eraseCancel", { defaultValue: "Cancel" })}
            </Button>
          </div>
        </div>
      )}
    </div>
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
            <PasskeyFailedOptions busy={busy} />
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
