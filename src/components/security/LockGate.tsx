import { useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppLock } from "@/lib/appLock";
import logoSquareLight from "@/assets/logo-square-light.png";
import logoSquareDark from "@/assets/logo-square-dark.png";

/**
 * Covers the whole app while the app lock is closed (phones only).
 *
 * The app underneath stays mounted, so a half-filled form survives a lock, but
 * it is hidden and inert: nothing on it can be seen, focused or read by a
 * screen reader. The phone asks for Face ID, a fingerprint or the passcode as
 * soon as the cover appears; the button asks again after a cancel.
 */
export const LockGate = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();
  const { supported, locked, busy, failedToUnlock, controller } = useAppLock();
  const askedThisLock = useRef(false);

  const unlock = () => {
    void controller?.unlock(
      t("appLock.lock.unlockReason", { defaultValue: "Unlock Vaulted Money" }),
    );
  };

  useEffect(() => {
    if (!locked) {
      askedThisLock.current = false;
      return;
    }
    if (askedThisLock.current || busy) return;
    askedThisLock.current = true;
    unlock();
    // `unlock` reads only stable values; run once per lock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked, busy]);

  if (!supported) return <>{children}</>;

  return (
    <>
      <div inert={locked} style={locked ? { visibility: "hidden" } : undefined}>
        {children}
      </div>
      {locked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="app-lock-title"
          className="fixed inset-0 z-[1000] flex flex-col items-center justify-center gap-6 bg-background px-6 pb-[var(--safe-area-bottom,0px)] text-center text-foreground"
        >
          <img
            src={logoSquareLight}
            alt=""
            className="h-20 w-20 rounded-2xl dark:hidden"
          />
          <img
            src={logoSquareDark}
            alt=""
            className="hidden h-20 w-20 rounded-2xl dark:block"
          />
          <div className="space-y-2">
            <h1 id="app-lock-title" className="text-xl font-semibold">
              {t("appLock.lock.title", {
                defaultValue: "Vaulted Money is locked",
              })}
            </h1>
            <p className="max-w-xs text-sm text-muted-foreground">
              {failedToUnlock
                ? t("appLock.lock.failed", {
                    defaultValue: "Could not unlock. Try again.",
                  })
                : t("appLock.lock.body", {
                    defaultValue:
                      "Unlock with Face ID, a fingerprint or your passcode to continue.",
                  })}
            </p>
          </div>
          <Button onClick={unlock} disabled={busy} className="min-w-40">
            <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("appLock.lock.unlock", { defaultValue: "Unlock" })}
          </Button>
        </div>
      )}
    </>
  );
};
