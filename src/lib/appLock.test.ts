import { afterEach, describe, expect, it, vi } from "vitest";
import { AppLockController, DEFAULT_LOCK_TIMEOUT } from "@/lib/appLock";
import { createNativeSecretsBackend } from "@/lib/nativeSecretsBackend";
import type { LockStatus, VaultedLockPlugin } from "@/lib/nativeLock";
import type { SecretsBackend } from "@/lib/secureSecrets";

type ReadAllResult = Awaited<ReturnType<VaultedLockPlugin["readAll"]>>;

const noLegacy: SecretsBackend = {
  get: () => "",
  set: () => {},
  remove: () => {},
};

const setup = (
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
        return { state: "needs_auth" as const, secrets: {} };
      }
      if (prompt && options.cancelPrompts) {
        return { state: "cancelled" as const, secrets: {} };
      }
      return { state: "ok" as const, secrets: { "ai.apiKey.a": "k1" } };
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
  const backend = createNativeSecretsBackend(plugin, noLegacy);
  let isActiveListener: (isActive: boolean) => void = () => {};
  let clock = 1_000_000;
  const storage = new Map<string, string>();
  const controller = new AppLockController({
    plugin,
    backend,
    onActiveChange: (listener) => {
      isActiveListener = listener;
      return () => {};
    },
    storage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => void storage.set(key, value),
    },
    now: () => clock,
  });
  return {
    plugin,
    backend,
    controller,
    storage,
    goBackground: () => isActiveListener(false),
    comeBack: (afterMinutes: number) => {
      clock += afterMinutes * 60_000;
      isActiveListener(true);
    },
  };
};

afterEach(() => vi.restoreAllMocks());

describe("AppLockController", () => {
  it("is off by default, with the 2 minute timeout", async () => {
    const { controller } = setup();
    await controller.ready;

    expect(controller.getSnapshot()).toMatchObject({
      supported: true,
      loaded: true,
      enabled: false,
      locked: false,
      minutes: DEFAULT_LOCK_TIMEOUT,
      hasPasscode: true,
    });
  });

  it("starts locked when the lock is on, and unlocks with the phone's prompt", async () => {
    const { controller, backend } = setup({ lockRequired: true });
    await controller.ready;
    expect(controller.getSnapshot().locked).toBe(true);
    expect(backend.get("ai.apiKey.a")).toBe("");

    expect(await controller.unlock("Unlock")).toBe("ok");

    expect(controller.getSnapshot().locked).toBe(false);
    expect(backend.get("ai.apiKey.a")).toBe("k1");
  });

  it("stays locked when the prompt is cancelled", async () => {
    const { controller } = setup(
      { lockRequired: true },
      { cancelPrompts: true },
    );
    await controller.ready;

    expect(await controller.unlock("Unlock")).toBe("cancelled");
    expect(controller.getSnapshot().locked).toBe(true);
  });

  it("locks after the chosen time away, not before", async () => {
    const { controller, backend, goBackground, comeBack } = setup({
      lockRequired: true,
    });
    await controller.ready;
    await controller.unlock("Unlock");
    controller.setMinutes(5);

    goBackground();
    comeBack(4.9);
    expect(controller.getSnapshot().locked).toBe(false);

    goBackground();
    comeBack(5);
    expect(controller.getSnapshot().locked).toBe(true);
    expect(backend.get("ai.apiKey.a")).toBe("");
  });

  it("remembers the timeout choice", async () => {
    const { controller, storage } = setup();
    await controller.ready;

    controller.setMinutes(15);

    expect(storage.get("vm.appLock.minutes")).toBe("15");
  });

  it("never locks when the lock is off", async () => {
    const { controller, goBackground, comeBack } = setup();
    await controller.ready;

    goBackground();
    comeBack(60);

    expect(controller.getSnapshot().locked).toBe(false);
  });

  it("refuses to turn on without a phone passcode", async () => {
    const { controller, plugin } = setup({ hasPasscode: false });
    await controller.ready;

    expect(await controller.setEnabled(true, "Confirm")).toBe(false);
    expect(plugin.setLockRequired).not.toHaveBeenCalled();
    expect(controller.getSnapshot().enabled).toBe(false);
  });

  it("turns on and off through the phone's confirmation", async () => {
    const { controller, plugin } = setup();
    await controller.ready;

    expect(await controller.setEnabled(true, "Confirm")).toBe(true);
    expect(controller.getSnapshot()).toMatchObject({
      enabled: true,
      locked: false,
    });
    expect(plugin.setLockRequired).toHaveBeenCalledWith({
      required: true,
      reason: "Confirm",
    });

    expect(await controller.setEnabled(false, "Confirm")).toBe(true);
    expect(controller.getSnapshot().enabled).toBe(false);
  });

  it("stays off when the confirmation is cancelled", async () => {
    const { controller } = setup({}, { cancelPrompts: true });
    await controller.ready;

    expect(await controller.setEnabled(true, "Confirm")).toBe(false);
    expect(controller.getSnapshot().enabled).toBe(false);
  });

  it("drops the lock instead of locking the person out when the passcode was removed", async () => {
    const { controller, plugin } = setup({
      lockRequired: true,
      hasPasscode: false,
    });
    await controller.ready;

    expect(controller.getSnapshot()).toMatchObject({
      enabled: false,
      locked: false,
      droppedBecauseNoPasscode: true,
    });
    expect(plugin.setLockRequired).toHaveBeenCalledWith({
      required: false,
      reason: "",
    });
  });
});
