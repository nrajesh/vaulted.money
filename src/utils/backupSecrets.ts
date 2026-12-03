import type { AIProvider, BackupConfig } from "@/types/dataProvider";
import { getSecret, removeSecret, setSecret } from "@/lib/secureSecrets";

/*
 * Secrets that must never travel inside a backup, sync file, safety copy or
 * Local API export, and must never be taken from one.
 *
 * - `BackupConfig.passwordHash` holds the scheduled-backup password itself
 *   (the name is historical). It stays on this device only, so an export can
 *   never be used to open the encrypted backups.
 *   The password is kept in SecureSecrets (the phone's Keychain or Keystore
 *   once that backend is on), not in the database row. The data provider
 *   puts it back on a schedule when it hands one out, so callers still see
 *   `passwordHash`, and the Local API never returns it.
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
    const clean = withoutBackupPassword(config) as BackupConfig;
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
 * A schedule row as stored in the database (no password) plus the password
 * that SecureSecrets holds for it. A row written before passwords moved
 * still carries its own `passwordHash`; that one is used until the row is
 * migrated.
 */
export const withStoredBackupPassword = (
  config: BackupConfig,
): BackupConfig => {
  const password =
    getSecret(backupPasswordSecret(config.id)) || config.passwordHash;
  return password ? { ...config, passwordHash: password } : config;
};

/**
 * Moves the password of `config` into SecureSecrets and returns the row to
 * store without it. A config without a `passwordHash` key leaves the stored
 * password alone; an empty one removes it.
 */
export const storeBackupPassword = <T extends Partial<BackupConfig>>(
  config: T,
  scheduleId: string,
): Omit<T, "passwordHash"> => {
  if ("passwordHash" in config) {
    const password = config.passwordHash;
    if (password) setSecret(backupPasswordSecret(scheduleId), password);
    else removeSecret(backupPasswordSecret(scheduleId));
  }
  return withoutBackupPassword(config);
};

/** Forgets the password of a deleted schedule. */
export const forgetBackupPassword = (scheduleId: string) =>
  removeSecret(backupPasswordSecret(scheduleId));
