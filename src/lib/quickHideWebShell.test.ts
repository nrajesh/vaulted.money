import { describe, expect, it, vi } from "vitest";
import { createWebShell, HIDDEN_KEY } from "@/lib/quickHideWebShell";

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
});
