import { webcrypto } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  createWebShell,
  HIDDEN_KEY,
  type PasskeyDeps,
} from "@/lib/quickHideWebShell";
import { loadPasskey, type PasskeyCredential } from "@/lib/quickHidePasskey";

// jsdom has no SubtleCrypto; Node's is the real thing.
beforeAll(() => {
  vi.stubGlobal("crypto", webcrypto);
});

const makeStorage = () => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
};

describe("website quick hide shell", () => {
  it("remembers hidden across a reload", async () => {
    const storage = makeStorage();
    const shell = createWebShell(storage, () => () => {});
    shell.setHidden(true);
    expect(storage.data.get(HIDDEN_KEY)).toBe("1");
    expect(await createWebShell(storage, () => () => {}).readHidden()).toBe(
      true,
    );
  });

  it("unlocks with a click until a passkey exists", async () => {
    const storage = makeStorage();
    const shell = createWebShell(storage, () => () => {});
    shell.setHidden(true);
    expect(await shell.unlockMethod()).toBe("click");
    expect(await shell.unlock()).toBe("ok");
    expect(storage.data.has(HIDDEN_KEY)).toBe(false);
  });

  it("follows another tab through the storage event", () => {
    const storage = makeStorage();
    let fire: (key: string | null) => void = () => {};
    const shell = createWebShell(storage, (listener) => {
      fire = listener;
      return () => {};
    });
    const seen = vi.fn();
    shell.onHiddenChange(seen);
    storage.data.set(HIDDEN_KEY, "1");
    fire(HIDDEN_KEY);
    expect(seen).toHaveBeenLastCalledWith(true);
    storage.data.delete(HIDDEN_KEY);
    fire(HIDDEN_KEY);
    expect(seen).toHaveBeenLastCalledWith(false);
    fire("something-else");
    expect(seen).toHaveBeenCalledTimes(2);
  });

  it("still works when storage is blocked", async () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    const shell = createWebShell(blocked, () => () => {});
    expect(await shell.readHidden()).toBe(false);
    expect(() => shell.setHidden(true)).not.toThrow();
  });

  describe("with a passkey", () => {
    const record: PasskeyCredential = { id: "id", publicKey: "key", alg: -7 };
    const deps = (overrides: Partial<PasskeyDeps> = {}): PasskeyDeps => ({
      supported: async () => true,
      create: async () => record,
      check: async () => true,
      ...overrides,
    });
    const make = (passkeys: PasskeyDeps) => {
      const storage = makeStorage();
      const shell = createWebShell(storage, () => () => {}, passkeys);
      return { storage, shell };
    };

    it("offers a passkey only where the browser supports it", async () => {
      expect(await make(deps()).shell.passkey?.status()).toBe("none");
      expect(
        await make(
          deps({ supported: async () => false }),
        ).shell.passkey?.status(),
      ).toBe("unavailable");
    });

    it("keeps the passkey it set up, and removes it again", async () => {
      const { shell, storage } = make(deps());
      const code = await shell.passkey?.setUp();
      expect(code).toMatch(/^([A-Z2-9]{4}-){4}[A-Z2-9]{4}$/);
      expect(loadPasskey(storage)).toMatchObject(record);
      // Only a hash is kept.
      expect(storage.data.get("vm.quickHide.passkey")).not.toContain(
        String(code).replace(/-/g, ""),
      );
      expect(await shell.passkey?.status()).toBe("set");
      await shell.passkey?.remove();
      expect(loadPasskey(storage)).toBeNull();
    });

    it("sets up nothing when the person cancels", async () => {
      const { shell, storage } = make(deps({ create: async () => null }));
      expect(await shell.passkey?.setUp()).toBeNull();
      expect(loadPasskey(storage)).toBeNull();
    });

    it("unlocks only when the passkey checks out", async () => {
      let good = false;
      const { shell, storage } = make(deps({ check: async () => good }));
      await shell.passkey?.setUp();
      shell.setHidden(true);
      expect(await shell.unlockMethod()).toBe("passkey");

      expect(await shell.unlock()).toBe("failed");
      expect(storage.data.get(HIDDEN_KEY)).toBe("1");

      good = true;
      expect(await shell.unlock()).toBe("ok");
      expect(storage.data.has(HIDDEN_KEY)).toBe(false);
    });

    it("never shuts the person out: a passkey the browser cannot use falls back to a click", async () => {
      let supported = true;
      const { shell, storage } = make(
        deps({ supported: async () => supported, check: async () => false }),
      );
      await shell.passkey?.setUp();
      shell.setHidden(true);
      supported = false;
      expect(await shell.unlockMethod()).toBe("click");
      expect(await shell.unlock()).toBe("ok");
      expect(storage.data.has(HIDDEN_KEY)).toBe(false);
    });

    it("has no way past the passkey except the recovery code", async () => {
      const { shell } = make(deps({ check: async () => false }));
      expect(shell.unlockWithout).toBeUndefined();
    });

    it("the recovery code unlocks, and turns the passkey off", async () => {
      const { shell, storage } = make(deps({ check: async () => false }));
      const code = (await shell.passkey?.setUp()) as string;
      shell.setHidden(true);
      expect(await shell.unlock()).toBe("failed");

      expect(await shell.passkey?.recover(code)).toBe(true);
      expect(loadPasskey(storage)).toBeNull();
      expect(storage.data.has(HIDDEN_KEY)).toBe(false);
      expect(await shell.unlockMethod()).toBe("click");
    });

    it("a wrong or empty recovery code changes nothing", async () => {
      const { shell, storage } = make(deps({ check: async () => false }));
      await shell.passkey?.setUp();
      shell.setHidden(true);

      expect(await shell.passkey?.recover("AAAA-AAAA-AAAA-AAAA-AAAA")).toBe(
        false,
      );
      expect(await shell.passkey?.recover("")).toBe(false);
      expect(loadPasskey(storage)).not.toBeNull();
      expect(storage.data.get(HIDDEN_KEY)).toBe("1");
    });

    it("an old code stops working once a new passkey is set up", async () => {
      const { shell, storage } = make(deps({ check: async () => false }));
      const first = (await shell.passkey?.setUp()) as string;
      const second = (await shell.passkey?.setUp()) as string;
      shell.setHidden(true);
      expect(await shell.passkey?.recover(first)).toBe(false);
      expect(storage.data.get(HIDDEN_KEY)).toBe("1");
      expect(await shell.passkey?.recover(second)).toBe(true);
    });

    it("there is nothing to recover when no passkey is set", async () => {
      const { shell, storage } = make(deps());
      shell.setHidden(true);
      expect(await shell.passkey?.recover("AAAA-AAAA-AAAA-AAAA-AAAA")).toBe(
        false,
      );
      expect(storage.data.get(HIDDEN_KEY)).toBe("1");
    });
  });
});
