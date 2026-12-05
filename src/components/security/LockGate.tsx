import { useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LockCover } from "@/components/security/LockCover";
import { useAppLock } from "@/lib/appLock";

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
        <LockCover
          title={t("appLock.lock.title", {
            defaultValue: "Vaulted Money is locked",
          })}
          body={
            failedToUnlock
              ? t("appLock.lock.failed", {
                  defaultValue: "Could not unlock. Try again.",
                })
              : t("appLock.lock.body", {
                  defaultValue:
                    "Unlock with Face ID, a fingerprint or your passcode to continue.",
                })
          }
          unlockLabel={t("appLock.lock.unlock", { defaultValue: "Unlock" })}
          onUnlock={unlock}
          busy={busy}
        />
      )}
    </>
  );
};
