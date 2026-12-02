import type { AIProvider, BackupConfig } from "@/types/dataProvider";

/*
 * Secrets that must never travel inside a backup, sync file, safety copy or
 * Local API export, and must never be taken from one.
 *
 * - `BackupConfig.passwordHash` holds the scheduled-backup password itself
 *   (the name is historical). It stays on this device only, so an export can
 *   never be used to open the encrypted backups.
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
