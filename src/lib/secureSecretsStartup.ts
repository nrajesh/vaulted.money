import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { VaultedLock } from "@/lib/nativeLock";
import { createNativeSecretsBackend } from "@/lib/nativeSecretsBackend";
import { AppLockController, setRunningAppLock } from "@/lib/appLock";
import { moveSecretsToSecureStore } from "@/lib/secretsMigration";
import { localStorageBackend, setSecretsBackend } from "@/lib/secureSecrets";

/** How long start-up waits for the phone's secure store before showing the app. */
const START_WAIT_MS = 2500;

/**
 * Phones only: puts the Keychain or Keystore behind SecureSecrets, starts the
 * app lock, and moves secrets left in app storage into the secure store.
 * Web and desktop keep today's storage and do nothing here.
 *
 * Reads are not trusted until the store says it is available, so a slow or
 * locked store never looks like "no secrets"; the wait below only decides how
 * long the first screen is held back.
 */
export const startSecureSecrets = async (): Promise<void> => {
  if (!Capacitor.isNativePlatform()) return;

  const backend = createNativeSecretsBackend(VaultedLock, localStorageBackend);
  setSecretsBackend(backend);

  const controller = new AppLockController({
    plugin: VaultedLock,
    backend,
    onActiveChange: (listener) => {
      const handle = App.addListener("appStateChange", (event) =>
        listener(event.isActive),
      );
      return () => void handle.then((registered) => registered.remove());
    },
    storage: localStorage,
    now: Date.now,
  });
  setRunningAppLock(controller);

  // Move leftovers now, and again after every unlock (the first run is
  // skipped while the store is locked). Runs never overlap.
  let moving: Promise<unknown> = Promise.resolve();
  const moveLeftovers = () => {
    if (!backend.available?.()) return;
    moving = moving
      .then(() => moveSecretsToSecureStore(localStorageBackend, backend))
      .catch((error) => console.error("Moving secrets failed", error));
  };
  backend.subscribe(moveLeftovers);

  await Promise.race([
    controller.ready.then(moveLeftovers),
    new Promise((resolve) => setTimeout(resolve, START_WAIT_MS)),
  ]);
};
