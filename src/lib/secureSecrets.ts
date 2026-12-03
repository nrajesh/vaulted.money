/*
 * The one place secrets are stored: AI keys and the sync passphrase (the
 * scheduled-backup password joins them when the phone backend lands).
 *
 * Callers read and write synchronously. Which store sits behind that is the
 * backend's business:
 *   - web and desktop: localStorage, under the same keys as before this
 *     module existed, so nothing moves and nothing needs migrating;
 *   - iPhone and Android (a later change): the Keychain or Keystore. That
 *     backend loads every secret into memory when the app starts, answers
 *     reads from memory, and writes through to the phone's secure store.
 *
 * Secrets never go into a backup, sync file or Local API export; see
 * `src/utils/backupSecrets.ts`.
 */

export interface SecretsBackend {
  /** The secret's value, or "" when there is none. Never throws. */
  get(name: string): string;
  /** Stores a value. Never throws; a blocked store keeps nothing. */
  set(name: string, value: string): void;
  remove(name: string): void;
  /** Resolves once the backend can answer reads (phones load at start). */
  ready?: Promise<void>;
  /**
   * True for the phone's Keychain or Keystore (and later the desktop's
   * safeStorage). Only then do secrets that used to sit in a database row
   * (the backup password) move out of it. Web and desktop keep today's
   * storage until their own secure backend exists.
   */
  secure?: boolean;
  /**
   * False while the store is still loading or is locked. An empty read then
   * means "not known", not "no secret", so callers must not act on it (for
   * example, pausing a backup because its password looks missing).
   */
  available?(): boolean;
  /**
   * Writes through to the real store, reads the value back from there and
   * resolves true only if it matches. The synchronous `get` answers from
   * memory on phones, so it cannot prove a migration worked; this can.
   */
  writeVerified?(name: string, value: string): Promise<boolean>;
  /** Every secret name the store holds (used by migrations). */
  names?(): string[];
}

/** Secret names. One function per kind, so a name is spelled in one place. */
export const aiApiKeySecret = (providerId: string) => `ai.apiKey.${providerId}`;
export const SYNC_PASSPHRASE_SECRET = "sync.passphrase";

const AI_API_KEY_PREFIX = "vaultedmoney_ai_apiKey_";
// Keys saved before the rename from Budget It. This must differ from the
// current prefix: writing removes the legacy key, so identical prefixes would
// delete every key the moment it is saved.
const LEGACY_AI_API_KEY_PREFIX = "budgetit_ai_apiKey_";
const AI_SECRET_PREFIX = "ai.apiKey.";

/** The localStorage key a secret has always lived under. */
const storageKeyFor = (name: string): string => {
  if (name.startsWith(AI_SECRET_PREFIX)) {
    return `${AI_API_KEY_PREFIX}${name.slice(AI_SECRET_PREFIX.length)}`;
  }
  if (name === SYNC_PASSPHRASE_SECRET) return "vm.sync.passphrase";
  return `vaultedmoney_secret_${name}`;
};

const legacyStorageKeyFor = (name: string): string | null =>
  name.startsWith(AI_SECRET_PREFIX)
    ? `${LEGACY_AI_API_KEY_PREFIX}${name.slice(AI_SECRET_PREFIX.length)}`
    : null;

/** Reverse of `storageKeyFor` for every key this backend can hold. */
const nameForStorageKey = (key: string): string | null => {
  if (key.startsWith(AI_API_KEY_PREFIX)) {
    return `${AI_SECRET_PREFIX}${key.slice(AI_API_KEY_PREFIX.length)}`;
  }
  if (key.startsWith(LEGACY_AI_API_KEY_PREFIX)) {
    return `${AI_SECRET_PREFIX}${key.slice(LEGACY_AI_API_KEY_PREFIX.length)}`;
  }
  if (key === "vm.sync.passphrase") return SYNC_PASSPHRASE_SECRET;
  if (key.startsWith("vaultedmoney_secret_")) {
    return key.slice("vaultedmoney_secret_".length);
  }
  return null;
};

export const localStorageBackend: SecretsBackend = {
  names() {
    const names = new Set<string>();
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        const name = key ? nameForStorageKey(key) : null;
        if (name) names.add(name);
      }
    } catch {
      // Storage blocked: nothing to list.
    }
    return [...names];
  },
  get(name) {
    try {
      const key = storageKeyFor(name);
      const value = localStorage.getItem(key);
      if (value) return value;
      const legacyKey = legacyStorageKeyFor(name);
      const legacy = legacyKey ? localStorage.getItem(legacyKey) : null;
      if (legacyKey && legacy) {
        localStorage.setItem(key, legacy);
        localStorage.removeItem(legacyKey);
        return legacy;
      }
    } catch {
      // Storage blocked: there is no secret to read.
    }
    return "";
  },
  set(name, value) {
    try {
      localStorage.setItem(storageKeyFor(name), value);
      const legacyKey = legacyStorageKeyFor(name);
      if (legacyKey) localStorage.removeItem(legacyKey);
    } catch {
      // Storage blocked: the secret lasts until the app is closed.
    }
  },
  remove(name) {
    try {
      localStorage.removeItem(storageKeyFor(name));
      const legacyKey = legacyStorageKeyFor(name);
      if (legacyKey) localStorage.removeItem(legacyKey);
    } catch {
      // Nothing to remove.
    }
  },
};

let backend: SecretsBackend = localStorageBackend;

/** Chooses where secrets live. Called once at start-up on phones. */
export const setSecretsBackend = (next: SecretsBackend) => {
  backend = next;
};

/** Resolves when secrets can be read (immediately on web and desktop). */
export const secretsReady = (): Promise<void> =>
  backend.ready ?? Promise.resolve();

export const getSecret = (name: string): string => backend.get(name);

export const setSecret = (name: string, value: string) => {
  if (value) backend.set(name, value);
  else backend.remove(name);
};

export const removeSecret = (name: string) => backend.remove(name);

/** True when secrets sit in a secure store rather than app storage. */
export const secretsAreSecure = (): boolean => backend.secure === true;

/** False while the store is loading or locked; see `SecretsBackend.available`. */
export const secretsAvailable = (): boolean => backend.available?.() ?? true;

/**
 * Stores a value and proves it is in the real store. Used by migrations,
 * which may remove the old copy only after this returns true.
 */
export const setSecretVerified = async (
  name: string,
  value: string,
): Promise<boolean> => {
  if (backend.writeVerified) return backend.writeVerified(name, value);
  backend.set(name, value);
  return backend.get(name) === value;
};
