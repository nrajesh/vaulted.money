import { describe, expect, it, vi } from "vitest";
import { moveSecretsToSecureStore } from "@/lib/secretsMigration";
import type { SecretsBackend } from "@/lib/secureSecrets";

const memoryStore = (
  initial: Record<string, string> = {},
  extra: Partial<SecretsBackend> = {},
): SecretsBackend & { data: Map<string, string> } => {
  const data = new Map(Object.entries(initial));
  return {
    data,
    get: (name) => data.get(name) ?? "",
    set: (name, value) => void data.set(name, value),
    remove: (name) => void data.delete(name),
    names: () => [...data.keys()],
    ...extra,
  };
};

describe("moveSecretsToSecureStore", () => {
  it("moves every secret and clears the old copy only after it is proven", async () => {
    const source = memoryStore({ "ai.apiKey.a": "k1", "sync.passphrase": "p" });
    const writeVerified = vi.fn(async () => true);
    const target = memoryStore({}, { writeVerified });

    const result = await moveSecretsToSecureStore(source, target);

    expect(result.moved.sort()).toEqual(["ai.apiKey.a", "sync.passphrase"]);
    expect(writeVerified).toHaveBeenCalledWith("ai.apiKey.a", "k1");
    expect(source.data.size).toBe(0);
  });

  it("keeps the old copy when the target cannot prove it stored the value", async () => {
    const source = memoryStore({ "ai.apiKey.a": "k1" });
    const target = memoryStore({}, { writeVerified: async () => false });

    const result = await moveSecretsToSecureStore(source, target);

    expect(result).toEqual({ moved: [], kept: ["ai.apiKey.a"] });
    expect(source.get("ai.apiKey.a")).toBe("k1");
  });

  it("can be run again after a crash between the write and the removal", async () => {
    // The target already holds the secret; the source still has a stale copy.
    const source = memoryStore({ "ai.apiKey.a": "stale" });
    const writeVerified = vi.fn(async () => true);
    const target = memoryStore({ "ai.apiKey.a": "newer" }, { writeVerified });

    const result = await moveSecretsToSecureStore(source, target);

    expect(result.moved).toEqual(["ai.apiKey.a"]);
    expect(target.get("ai.apiKey.a")).toBe("newer");
    expect(writeVerified).not.toHaveBeenCalled();
    expect(source.data.size).toBe(0);
  });

  it("does nothing while the target is locked or still loading", async () => {
    const source = memoryStore({ "ai.apiKey.a": "k1" });
    const target = memoryStore({}, { available: () => false });

    const result = await moveSecretsToSecureStore(source, target);

    expect(result).toEqual({ moved: [], kept: [] });
    expect(source.get("ai.apiKey.a")).toBe("k1");
  });

  it("reads back through get when the target has no write-through check", async () => {
    const source = memoryStore({ "sync.passphrase": "p" });
    const target = memoryStore();

    await moveSecretsToSecureStore(source, target);

    expect(target.get("sync.passphrase")).toBe("p");
    expect(source.data.size).toBe(0);
  });
});
