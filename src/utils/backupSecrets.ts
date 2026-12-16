import type { AIProvider, BackupConfig } from "@/types/dataProvider";
import { withoutFolderBookmark } from "@/utils/folderBookmark";
import {
  getSecret,
  removeSecret,
  secretsAreSecure,
  secretsAvailable,
  setSecret,
  setSecretVerified,
} from "@/lib/secureSecrets";

/*
 * Secrets that must never travel inside a backup, sync file, safety copy or
 * Local API export, and must never be taken from one.
 *
 * - `BackupConfig.passwordHash` holds the scheduled-backup password itself
 *   (the name is historical). It stays on this device only, so an export can
 *   never be used to open the encrypted backups.
 *   With a secure SecureSecrets backend (the phone's Keychain or Keystore),
 *   the password is kept there, not in the database row, and the data
 *   provider puts it back on a schedule when it hands one out, so callers
 *   still see `passwordHash`. On web and desktop (no secure backend yet) it
 *   stays in the row as before. The Local API never returns it either way.
 * - AI keys live in localStorage, keyed by provider id. Provider rows never
 *   carry one in current code, but older files might, so key-like fields are
 *   dropped on the way out and on the way in.
 */

const AI_KEY_FIELDS = ["api_key", "apiKey"] as const;

/** A backup schedule as it may leave the device: without its password. */
export const withoutBackupPassword = <T extends Partial<BackupConfig>>(
  config: T,
): Omit<T, "passwordHash"> => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...rest } = config;
  return rest;
};

/** A provider row without any key-like field. */
export const withoutAiKeyFields = <T extends Record<string, unknown>>(
  provider: T,
): T => {
  const copy = { ...provider };
  for (const field of AI_KEY_FIELDS) delete copy[field];
  return copy;
};

/**
 * Backup schedules from a file, ready to store on this device: the file's
 * password (if any) is ignored and this device's own password for the same
 * schedule id is kept, so restoring never changes or reveals it.
 */
export const backupConfigsForRestore = (
  incoming: Partial<BackupConfig>[],
  existing: BackupConfig[],
): BackupConfig[] => {
  const localPasswords = new Map(
    existing
      .filter((config) => config.passwordHash)
      .map((config) => [config.id, config.passwordHash as string]),
  );
  return incoming.map((config) => {
    const clean = withoutFolderBookmark(
      withoutBackupPassword(config) as BackupConfig,
    );
    const local = localPasswords.get(clean.id);
    return local ? { ...clean, passwordHash: local } : clean;
  });
};

/**
 * Provider ids whose address a restore would change. Their stored API keys
 * must be forgotten, so a key is never sent to a new address that came from a
 * file without the person typing it again.
 */
export const providersWithChangedAddress = (
  incoming: Partial<AIProvider>[],
  existing: AIProvider[],
): string[] => {
  const before = new Map(existing.map((p) => [p.id, p.baseUrl]));
  return incoming
    .filter(
      (p) =>
        typeof p.id === "string" &&
        before.has(p.id) &&
        before.get(p.id) !== p.baseUrl,
    )
    .map((p) => p.id as string);
};

/** SecureSecrets name of the password of one backup schedule. */
export const backupPasswordSecret = (scheduleId: string) =>
  `backup.password.${scheduleId}`;

/**
 * A schedule row as stored in the database plus its password. With a secure
 * backend the password comes from SecureSecrets; a row written before the
 * move may still carry its own `passwordHash`, which is used until the row
 * is migrated. Without one the row already holds it.
 */
export const withStoredBackupPassword = (
  config: BackupConfig,
): BackupConfig => {
  if (!secretsAreSecure() || !secretsAvailable()) return config;
  const password =
    getSecret(backupPasswordSecret(config.id)) || config.passwordHash;
  return password ? { ...config, passwordHash: password } : config;
};

/**
 * With a secure backend, moves the password of `config` into SecureSecrets
 * and returns the row to store without it. A config without a
 * `passwordHash` key leaves the stored password alone; an empty one removes
 * it. Without a secure backend the row is returned as it is. Throws while
 * the store is locked: losing a password silently would pause a schedule.
 */
export const storeBackupPassword = <T extends Partial<BackupConfig>>(
  config: T,
  scheduleId: string,
): T | Omit<T, "passwordHash"> => {
  if (!secretsAreSecure()) return config;
  if ("passwordHash" in config) {
    if (!secretsAvailable()) {
      throw new Error(
        "Secrets are locked; unlock the app to change a password",
      );
    }
    const password = config.passwordHash;
    if (password) setSecret(backupPasswordSecret(scheduleId), password);
    else removeSecret(backupPasswordSecret(scheduleId));
  }
  return withoutBackupPassword(config);
};

/**
 * Like `storeBackupPassword`, but waits until the phone has stored the
 * password and throws if it could not, so a row is never saved without the
 * password it depends on.
 */
export const storeBackupPasswordVerified = async <
  T extends Partial<BackupConfig>,
>(
  config: T,
  scheduleId: string,
): Promise<T | Omit<T, "passwordHash">> => {
  if (!secretsAreSecure()) return config;
  if ("passwordHash" in config) {
    if (!secretsAvailable()) {
      throw new Error(
        "Secrets are locked; unlock the app to change a password",
      );
    }
    const password = config.passwordHash;
    if (password) {
      if (
        !(await setSecretVerified(backupPasswordSecret(scheduleId), password))
      )
        throw new Error("The password could not be saved on this phone");
    } else removeSecret(backupPasswordSecret(scheduleId));
  }
  return withoutBackupPassword(config);
};

/** The row to bulk-store: password-free only when a secure backend holds it. */
export const withoutBackupPasswordIfSecure = <T extends Partial<BackupConfig>>(
  config: T,
): T | Omit<T, "passwordHash"> =>
  secretsAreSecure() ? withoutBackupPassword(config) : config;

/** Forgets the password of a deleted schedule. */
export const forgetBackupPassword = (scheduleId: string) => {
  if (secretsAreSecure() && secretsAvailable()) {
    removeSecret(backupPasswordSecret(scheduleId));
  }
};
