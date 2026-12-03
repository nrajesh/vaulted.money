import type { SecretsBackend } from "@/lib/secureSecrets";

/*
 * Moves secrets from the store they used to live in (localStorage) into a
 * secure one. Safe to stop at any point and to run again.
 *
 * For each secret: write it to the target, have the target prove it can read
 * the same value back from the real store, and only then remove the old copy.
 * A crash after the write but before the removal leaves two copies, and the
 * next run finds the target already has it and just removes the old one.
 */

export interface SecretsMigrationResult {
  /** Secrets now only in the target. */
  moved: string[];
  /** Secrets left in the source because the target could not prove it. */
  kept: string[];
}

export const moveSecretsToSecureStore = async (
  source: SecretsBackend,
  target: SecretsBackend,
): Promise<SecretsMigrationResult> => {
  const result: SecretsMigrationResult = { moved: [], kept: [] };
  // An empty read from a locked or loading store means "not known".
  if (target.available && !target.available()) return result;

  const alreadyThere = new Set(target.names?.() ?? []);
  for (const name of source.names?.() ?? []) {
    const value = source.get(name);
    if (!value) continue;

    // The target's copy is the newer one: never overwrite it with a stale
    // copy a crashed run left behind.
    if (alreadyThere.has(name)) {
      source.remove(name);
      result.moved.push(name);
      continue;
    }

    const proven = target.writeVerified
      ? await target.writeVerified(name, value)
      : (target.set(name, value), target.get(name) === value);
    if (proven) {
      source.remove(name);
      result.moved.push(name);
    } else {
      result.kept.push(name);
    }
  }
  return result;
};
