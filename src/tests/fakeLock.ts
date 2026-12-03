import { vi } from "vitest";
import { AppLockController, setRunningAppLock } from "@/lib/appLock";
import { createNativeSecretsBackend } from "@/lib/nativeSecretsBackend";
import type { LockStatus, VaultedLockPlugin } from "@/lib/nativeLock";

type ReadAllResult = Awaited<ReturnType<VaultedLockPlugin["readAll"]>>;

/**
 * A running app lock with a fake phone plugin, for component tests.
 * Call `setRunningAppLock(null)` in `afterEach`.
 */
export const startFakeAppLock = async (
  initial: Partial<LockStatus> = {},
  options: { cancelPrompts?: boolean } = {},
) => {
  const status: LockStatus = {
    hasPasscode: true,
    biometry: "face",
    lockRequired: false,
    ...initial,
  };
  const plugin: VaultedLockPlugin = {
    status: vi.fn(async () => ({ ...status })),
    authenticate: vi.fn(async () => ({ ok: true })),
    readAll: vi.fn(async ({ prompt }): Promise<ReadAllResult> => {
      if (status.lockRequired && !prompt) {
        return { state: "needs_auth", secrets: {} };
      }
      if (prompt && options.cancelPrompts) {
        return { state: "cancelled", secrets: {} };
      }
      return { state: "ok", secrets: {} };
    }),
    read: vi.fn(async () => ({ value: "" })),
    write: vi.fn(async () => {}),
    remove: vi.fn(async () => {}),
    lock: vi.fn(async () => {}),
    setLockRequired: vi.fn(async ({ required }) => {
      if (options.cancelPrompts) return { ok: false, cancelled: true };
      status.lockRequired = required;
      return { ok: true };
    }),
  };
  const backend = createNativeSecretsBackend(plugin, {
    get: () => "",
    set: () => {},
    remove: () => {},
  });
  const controller = new AppLockController({
    plugin,
    backend,
    onActiveChange: () => () => {},
    storage: { getItem: () => null, setItem: () => {} },
    now: () => 0,
  });
  setRunningAppLock(controller);
  await controller.ready;
  return { controller, plugin, backend };
};
