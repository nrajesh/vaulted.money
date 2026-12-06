import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { LockCover } from "@/components/security/LockCover";
import { SlideToConfirm } from "@/components/security/SlideToConfirm";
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
  // A new slider after a failed erase, so it can be slid again.
  const [attempt, setAttempt] = useState(0);

  const erase = async () => {
    setErasing(true);
    setFailed(false);
    try {
      await eraseThisBrowser(dataProvider);
    } catch (error) {
      console.error("Erasing this browser failed", error);
      setFailed(true);
      setAttempt((count) => count + 1);
      setErasing(false);
    }
  };

  return (
    <div className="max-w-xs space-y-3">
      <p className="text-sm text-muted-foreground">
        {t("quickHide.cover.passkeyFailedHelp", {
          defaultValue:
            "The passkey didn't work. Try again, or erase this browser's data.",
        })}
      </p>
      {!confirming ? (
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => setConfirming(true)}
          className="h-auto min-h-11 whitespace-normal"
        >
          {t("quickHide.cover.erase", {
            defaultValue: "Erase and start fresh",
          })}
        </Button>
      ) : (
        <div
          role="alert"
          className="space-y-3 rounded-md border bg-muted/40 p-3 text-sm text-foreground"
        >
          <p>
            {t("quickHide.cover.eraseConfirm", {
              defaultValue:
                "Deletes every book in this browser for good. You can restore a backup afterwards.",
            })}
          </p>
          {failed && (
            <p>
              {t("quickHide.cover.eraseFailed", {
                defaultValue: "Could not erase. Try again.",
              })}
            </p>
          )}
          {/* The hint belongs to the slider, and shows only while the slider
              has keyboard focus (touch users never see it). It stays in the
              page, so a screen reader still reads it as the description. */}
          <div className="group/erase space-y-2">
            <SlideToConfirm
              key={attempt}
              describedBy="erase-keys-hint"
              label={t("quickHide.cover.eraseSlide", {
                defaultValue: "Slide to erase everything",
              })}
              disabled={erasing}
              onConfirm={() => void erase()}
            />
            <p
              id="erase-keys-hint"
              className="hidden text-xs group-has-[:focus-visible]/erase:block"
            >
              {t("quickHide.cover.eraseKeys", {
                defaultValue: "Press the right arrow key to fill the slider.",
              })}
            </p>
          </div>
          <Button
            variant="outline"
            disabled={erasing}
            onClick={() => setConfirming(false)}
            className="h-auto min-h-11 whitespace-normal"
          >
            {t("quickHide.cover.eraseCancel", { defaultValue: "Cancel" })}
          </Button>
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

  // After a failed passkey the options below say what to do, so the line here
  // goes back to the plain instruction instead of a second "try again".
  const showFailedLine = failedToUnlock && method !== "passkey";
  const body = showFailedLine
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
        </LockCover>
      )}
    </>
  );
};
