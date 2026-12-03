import { useSyncExternalStore } from "react";
import type { BiometryKind, VaultedLockPlugin } from "@/lib/nativeLock";
import type {
  NativeSecretsBackend,
  UnlockResult,
} from "@/lib/nativeSecretsBackend";

/*
 * The app lock on iPhone and Android (phase 1 of specs/035).
 *
 * Opt-in. When on, the secrets sit behind Face ID, a fingerprint or the
 * phone's passcode, and the app locks on launch and after the chosen number
 * of minutes in the background. There is no app PIN: the phone's own passcode
 * is the fallback, because the phone rate-limits it in hardware.
 *
 * The controller is plain TypeScript with its collaborators passed in, so the
 * rules are tested without a phone. `useAppLock()` reads the one running
 * instance (there is none on web and desktop).
 */

export const LOCK_TIMEOUT_CHOICES = [2, 5, 15, 30] as const;
export type LockTimeoutMinutes = (typeof LOCK_TIMEOUT_CHOICES)[number];
export const DEFAULT_LOCK_TIMEOUT: LockTimeoutMinutes = 2;
const TIMEOUT_STORAGE_KEY = "vm.appLock.minutes";

export interface AppLockSnapshot {
  /** Phones only; false on web and desktop. */
  supported: boolean;
  /** The first status read has finished. */
  loaded: boolean;
  enabled: boolean;
  locked: boolean;
  minutes: LockTimeoutMinutes;
  /** Without a passcode the switch is unavailable. */
  hasPasscode: boolean;
  biometry: BiometryKind;
  /** The phone discarded the secrets; they must be entered again. */
  secretsLost: boolean;
  /** The lock was switched off because the phone's passcode was removed. */
  droppedBecauseNoPasscode: boolean;
  busy: boolean;
  /** The last unlock attempt failed (not cancelled): say so on the lock screen. */
  failedToUnlock: boolean;
}

const unsupported: AppLockSnapshot = {
  supported: false,
  loaded: true,
  enabled: false,
  locked: false,
  minutes: DEFAULT_LOCK_TIMEOUT,
  hasPasscode: false,
  biometry: "none",
  secretsLost: false,
  droppedBecauseNoPasscode: false,
  busy: false,
  failedToUnlock: false,
};

export interface AppLockDeps {
  plugin: VaultedLockPlugin;
  backend: NativeSecretsBackend;
  /** Calls back with true when the app comes to the front, false when it leaves. */
  onActiveChange: (listener: (isActive: boolean) => void) => () => void;
  storage: Pick<Storage, "getItem" | "setItem">;
  now: () => number;
}

const readMinutes = (storage: AppLockDeps["storage"]): LockTimeoutMinutes => {
  try {
    const value = Number(storage.getItem(TIMEOUT_STORAGE_KEY));
    if ((LOCK_TIMEOUT_CHOICES as readonly number[]).includes(value)) {
      return value as LockTimeoutMinutes;
    }
  } catch {
    // Storage blocked: use the default.
  }
  return DEFAULT_LOCK_TIMEOUT;
};

export class AppLockController {
  private snapshot: AppLockSnapshot;
  private listeners = new Set<() => void>();
  private leftAt: number | null = null;
  private stopWatching: () => void;
  readonly ready: Promise<void>;

  constructor(private readonly deps: AppLockDeps) {
    this.snapshot = {
      ...unsupported,
      supported: true,
      loaded: false,
      locked: true, // Closed until the first read says otherwise.
      minutes: readMinutes(deps.storage),
    };
    this.stopWatching = deps.onActiveChange((isActive) =>
      this.handleActiveChange(isActive),
    );
    deps.backend.subscribe(() => this.syncWithSecrets());
    this.ready = this.start();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  dispose() {
    this.stopWatching();
  }

  private update(changes: Partial<AppLockSnapshot>) {
    this.snapshot = { ...this.snapshot, ...changes };
    this.listeners.forEach((listener) => listener());
  }

  private async start() {
    await this.deps.backend.ready;
    let status = await this.deps.plugin.status();
    let dropped = false;
    if (status.lockRequired && !status.hasPasscode) {
      // The passcode was removed: the phone cannot ask for it any more, and
      // the secrets behind it are gone. Do not lock the person out.
      await this.deps.plugin.setLockRequired({
        required: false,
        reason: "",
      });
      status = { ...status, lockRequired: false };
      dropped = true;
      // Reload the (now empty) store so reads are trusted again.
      await this.deps.backend.unlock("");
    }
    this.update({
      loaded: true,
      enabled: status.lockRequired,
      locked: status.lockRequired && this.deps.backend.state() !== "ready",
      hasPasscode: status.hasPasscode,
      biometry: status.biometry,
      secretsLost: dropped || this.deps.backend.secretsWereLost(),
      droppedBecauseNoPasscode: dropped,
    });
  }

  /** Keeps `locked` and `secretsLost` in step with the secrets in memory. */
  private syncWithSecrets() {
    if (!this.snapshot.loaded) return;
    this.update({
      locked: this.snapshot.enabled && this.deps.backend.state() !== "ready",
      secretsLost: this.deps.backend.secretsWereLost(),
    });
  }

  private handleActiveChange(isActive: boolean) {
    if (!isActive) {
      this.leftAt = this.deps.now();
      return;
    }
    const leftAt = this.leftAt;
    this.leftAt = null;
    if (!this.snapshot.enabled || this.snapshot.locked || leftAt === null) {
      return;
    }
    const awayMinutes = (this.deps.now() - leftAt) / 60_000;
    if (awayMinutes >= this.snapshot.minutes) this.lockNow();
  }

  /** Locks at once and forgets the secrets in memory. */
  lockNow() {
    if (!this.snapshot.enabled) return;
    this.deps.backend.lock();
    this.update({ locked: true });
  }

  async unlock(reason: string): Promise<UnlockResult> {
    this.update({ busy: true });
    try {
      const result = await this.deps.backend.unlock(reason);
      this.update({
        locked: result === "cancelled" || result === "failed",
        failedToUnlock: result === "failed",
        secretsLost: this.deps.backend.secretsWereLost(),
      });
      return result;
    } finally {
      this.update({ busy: false });
    }
  }

  setMinutes(minutes: LockTimeoutMinutes) {
    try {
      this.deps.storage.setItem(TIMEOUT_STORAGE_KEY, String(minutes));
    } catch {
      // Storage blocked: the choice lasts until the app is closed.
    }
    this.update({ minutes });
  }

  /**
   * Turns the lock on or off. Both ask the phone to confirm (Face ID, a
   * fingerprint or the passcode). Returns false if the person cancelled or
   * the phone has no passcode.
   */
  async setEnabled(enabled: boolean, reason: string): Promise<boolean> {
    if (enabled && !this.snapshot.hasPasscode) return false;
    if (enabled === this.snapshot.enabled) return true;
    this.update({ busy: true });
    try {
      const result = await this.deps.plugin.setLockRequired({
        required: enabled,
        reason,
      });
      if (!result.ok) return false;
      this.update({ enabled, locked: false });
      return true;
    } finally {
      this.update({ busy: false });
    }
  }
}

let running: AppLockController | null = null;

/** Called once at start-up on phones. */
export const setRunningAppLock = (controller: AppLockController | null) => {
  running = controller;
};

export const getRunningAppLock = () => running;

const subscribeNothing = () => () => {};

/** The current lock state; `supported: false` where there is no app lock. */
export const useAppLock = (): AppLockSnapshot & {
  controller: AppLockController | null;
} => {
  const controller = running;
  const snapshot = useSyncExternalStore(
    controller ? controller.subscribe : subscribeNothing,
    controller ? controller.getSnapshot : () => unsupported,
    () => unsupported,
  );
  return { ...snapshot, controller };
};
