import type { SecretsBackend } from "@/lib/secureSecrets";
import type { VaultedLockPlugin } from "@/lib/nativeLock";

/*
 * The SecureSecrets backend for iPhone and Android: the Keychain or Keystore
 * behind the in-repo `VaultedLock` plugin.
 *
 * Callers read synchronously, so every secret is loaded into memory when the
 * app starts (or when it is unlocked) and reads are answered from there.
 * Writes update memory first and are then written through to the phone, in
 * order. Memory is emptied when the app locks.
 *
 * States:
 *   - "loading": the first read has not finished;
 *   - "locked": the lock is on and the person has not unlocked yet; an empty
 *     read then means "not known", never "no secret";
 *   - "ready": reads are trustworthy.
 */

export type NativeSecretsState = "loading" | "locked" | "ready";
export type UnlockResult = "ok" | "cancelled" | "unreadable" | "failed";

export interface NativeSecretsBackend extends SecretsBackend {
  secure: true;
  state(): NativeSecretsState;
  /**
   * True when the phone discarded the stored secrets (the passcode was
   * removed). They are gone; the app should say which ones to enter again.
   */
  secretsWereLost(): boolean;
  /** Shows the unlock prompt and loads the secrets into memory. */
  unlock(reason: string): Promise<UnlockResult>;
  /** Forgets the secrets in memory; the next read needs `unlock`. */
  lock(): void;
  /** Called whenever the state changes. */
  subscribe(listener: () => void): () => void;
}

export const createNativeSecretsBackend = (
  plugin: VaultedLockPlugin,
  /**
   * The store the secrets lived in before this one (localStorage). Reads fall
   * back to it for names not moved yet, so nothing looks missing while the
   * migration runs, and removals clear both.
   */
  legacy: SecretsBackend,
): NativeSecretsBackend => {
  const cache = new Map<string, string>();
  let state: NativeSecretsState = "loading";
  let lost = false;
  let failed = false;
  let writes: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  const notify = () => listeners.forEach((listener) => listener());

  /** Runs `task` after the earlier ones; resolves true when it succeeded. */
  const enqueue = (task: () => Promise<unknown>): Promise<boolean> => {
    const run = writes.then(task).then(
      () => true,
      (error) => {
        // The value stays in memory for this session; the next write retries
        // nothing, so say so loudly in the log.
        console.error("Saving a secret to the phone failed", error);
        return false;
      },
    );
    writes = run;
    return run;
  };

  const load = async (
    prompt: boolean,
    reason?: string,
  ): Promise<UnlockResult> => {
    try {
      const result = await plugin.readAll({ prompt, reason });
      if (result.state === "cancelled") return "cancelled";
      if (result.state === "needs_auth") {
        state = "locked";
        notify();
        return "cancelled";
      }
      cache.clear();
      lost = result.state === "unreadable";
      if (result.state === "ok") {
        for (const [name, value] of Object.entries(result.secrets)) {
          if (value) cache.set(name, value);
        }
      }
      state = "ready";
      // A later successful read clears an earlier failure.
      failed = false;
      notify();
      return lost ? "unreadable" : "ok";
    } catch (error) {
      console.error("Reading secrets from the phone failed", error);
      failed = true;
      if (state === "loading") state = "locked";
      notify();
      return "failed";
    }
  };

  const ready = load(false).then(() => undefined);

  return {
    secure: true,
    ready,
    available: () => state === "ready" && !failed,
    state: () => state,
    secretsWereLost: () => lost,
    names: () => [...cache.keys()],
    get(name) {
      if (state !== "ready") return "";
      return cache.get(name) || legacy.get(name);
    },
    set(name, value) {
      if (state !== "ready") {
        console.warn("A secret was not saved: the secure store is locked");
        return;
      }
      cache.set(name, value);
      // Keep the old copy until the phone has stored the new one, so a failed
      // or interrupted write never leaves the secret missing.
      void enqueue(() => plugin.write({ name, value })).then((stored) => {
        if (stored) legacy.remove(name);
      });
    },
    remove(name) {
      cache.delete(name);
      legacy.remove(name);
      if (state === "ready") void enqueue(() => plugin.remove({ name }));
    },
    async writeVerified(name, value) {
      if (state !== "ready") return false;
      cache.set(name, value);
      if (!(await enqueue(() => plugin.write({ name, value })))) return false;
      try {
        // Read from the phone itself, not from memory.
        const stored = await plugin.read({ name });
        return stored.value === value;
      } catch (error) {
        console.error("Reading a secret back from the phone failed", error);
        return false;
      }
    },
    unlock: (reason) => load(true, reason),
    lock() {
      void plugin.lock().catch((error) => {
        console.error("Locking the phone's secure store failed", error);
      });
      cache.clear();
      state = "locked";
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};
