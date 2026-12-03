import { registerPlugin } from "@capacitor/core";

/*
 * The in-repo native plugin for the phone: Face ID / fingerprint / passcode
 * prompts and the Keychain (iOS) or Keystore (Android) secret store. The
 * Swift and Java sides live in `ios/App/App/` and
 * `android/app/src/main/java/com/vaultedmoney/app/`. There is no web
 * implementation: only `Capacitor.isNativePlatform()` code may call it.
 */

export type BiometryKind = "none" | "face" | "touch" | "fingerprint" | "other";

export interface LockStatus {
  /** The phone has a passcode, pattern or password. The lock needs one. */
  hasPasscode: boolean;
  biometry: BiometryKind;
  /** Whether secrets are currently stored behind the unlock prompt. */
  lockRequired: boolean;
}

export type ReadAllState =
  /** `secrets` holds everything the store has. */
  | "ok"
  /** The lock is on and `prompt` was false: nothing was read. */
  | "needs_auth"
  /** The person dismissed the prompt. */
  | "cancelled"
  /**
   * The store exists but cannot be read (the passcode was removed, or the
   * system discarded the key). The secrets are gone and must be re-entered.
   */
  | "unreadable";

export interface VaultedLockPlugin {
  status(): Promise<LockStatus>;
  /** Asks for Face ID, a fingerprint or the passcode. */
  authenticate(options: { reason: string }): Promise<{
    ok: boolean;
    cancelled?: boolean;
  }>;
  /**
   * Reads every stored secret. With the lock on, `prompt: true` shows the
   * unlock prompt first; `prompt: false` returns "needs_auth" instead.
   */
  readAll(options: { prompt: boolean; reason?: string }): Promise<{
    state: ReadAllState;
    secrets: Record<string, string>;
  }>;
  /** Reads one secret straight from the store (never from memory). */
  read(options: { name: string }): Promise<{ value: string }>;
  write(options: { name: string; value: string }): Promise<void>;
  remove(options: { name: string }): Promise<void>;
  /**
   * Turns the unlock requirement on or off for the stored secrets. Native
   * code re-keys safely: write the new copy, read it back, then remove the
   * old one. Asks for authentication when turning it on.
   */
  /** Drops the authenticated session; the next read asks again. */
  lock(): Promise<void>;
  setLockRequired(options: {
    required: boolean;
    reason: string;
  }): Promise<{ ok: boolean; cancelled?: boolean }>;
}

export const VaultedLock = registerPlugin<VaultedLockPlugin>("VaultedLock");
