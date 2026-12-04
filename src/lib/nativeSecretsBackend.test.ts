import { describe, expect, it, vi } from "vitest";
import { createNativeSecretsBackend } from "@/lib/nativeSecretsBackend";
import type { ReadAllState, VaultedLockPlugin } from "@/lib/nativeLock";
import type { SecretsBackend } from "@/lib/secureSecrets";

type ReadAllResult = Awaited<ReturnType<VaultedLockPlugin["readAll"]>>;

const fakePlugin = (
  initial: Record<string, string> = {},
  readAllState: ReadAllState = "ok",
) => {
  const stored = new Map(Object.entries(initial));
  let lockOn = readAllState === "needs_auth";
  const plugin: VaultedLockPlugin = {
    status: vi.fn(async () => ({
      hasPasscode: true,
      biometry: "face" as const,
      lockRequired: lockOn,
    })),
    authenticate: vi.fn(async () => ({ ok: true })),
    readAll: vi.fn(async ({ prompt }): Promise<ReadAllResult> => {
      if (lockOn && !prompt) return { state: "needs_auth", secrets: {} };
      if (readAllState === "unreadable")
        return { state: "unreadable", secrets: {} };
      if (readAllState === "cancelled" && prompt)
        return { state: "cancelled", secrets: {} };
      return { state: "ok", secrets: Object.fromEntries(stored) };
    }),
    read: vi.fn(async ({ name }) => ({ value: stored.get(name) ?? "" })),
    write: vi.fn(async ({ name, value }) => void stored.set(name, value)),
    remove: vi.fn(async ({ name }) => void stored.delete(name)),
    lock: vi.fn(async () => {}),
    setLockRequired: vi.fn(async ({ required }) => {
      lockOn = required;
      return { ok: true };
    }),
  };
  return { plugin, stored };
};

const legacyStore = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  const store: SecretsBackend = {
    get: (name) => data.get(name) ?? "",
    set: (name, value) => void data.set(name, value),
    remove: (name) => void data.delete(name),
  };
  return { store, data };
};

describe("native secrets backend", () => {
  it("loads every secret into memory at start and answers reads from there", async () => {
    const { plugin } = fakePlugin({ "ai.apiKey.a": "k1" });
    const backend = createNativeSecretsBackend(plugin, legacyStore().store);

    await backend.ready;

    expect(backend.available?.()).toBe(true);
    expect(backend.get("ai.apiKey.a")).toBe("k1");
    expect(plugin.readAll).toHaveBeenCalledTimes(1);
  });

  it("writes through to the phone, in order, and removes from both stores", async () => {
    const { plugin, stored } = fakePlugin();
    const legacy = legacyStore({ "sync.passphrase": "old" });
    const backend = createNativeSecretsBackend(plugin, legacy.store);
    await backend.ready;

    backend.set("sync.passphrase", "new");
    expect(backend.get("sync.passphrase")).toBe("new");
    await vi.waitFor(() => expect(legacy.data.size).toBe(0));
    backend.remove("sync.passphrase");
    await backend.writeVerified?.("x", "y");

    expect(stored.has("sync.passphrase")).toBe(false);
    expect(stored.get("x")).toBe("y");
  });

  it("falls back to the old store for a secret not moved yet", async () => {
    const { plugin } = fakePlugin();
    const backend = createNativeSecretsBackend(
      plugin,
      legacyStore({ "ai.apiKey.a": "from-localstorage" }).store,
    );
    await backend.ready;

    expect(backend.get("ai.apiKey.a")).toBe("from-localstorage");
  });

  it("is locked, and reads nothing, until unlocked; lock empties memory again", async () => {
    const { plugin } = fakePlugin({ "ai.apiKey.a": "k1" }, "needs_auth");
    const backend = createNativeSecretsBackend(plugin, legacyStore().store);
    await backend.ready;

    expect(backend.state()).toBe("locked");
    expect(backend.available?.()).toBe(false);
    expect(backend.get("ai.apiKey.a")).toBe("");

    expect(await backend.unlock("Unlock")).toBe("ok");
    expect(backend.get("ai.apiKey.a")).toBe("k1");

    backend.lock();
    expect(backend.state()).toBe("locked");
    expect(backend.get("ai.apiKey.a")).toBe("");
  });

  it("stays locked when the person cancels the prompt", async () => {
    const { plugin } = fakePlugin({}, "needs_auth");
    const backend = createNativeSecretsBackend(plugin, legacyStore().store);
    await backend.ready;
    vi.mocked(plugin.readAll).mockResolvedValueOnce({
      state: "cancelled",
      secrets: {},
    });

    expect(await backend.unlock("Unlock")).toBe("cancelled");
    expect(backend.state()).toBe("locked");
  });

  it("reports lost secrets when the phone discarded them", async () => {
    const { plugin } = fakePlugin({}, "unreadable");
    const backend = createNativeSecretsBackend(plugin, legacyStore().store);
    await backend.ready;

    expect(backend.secretsWereLost()).toBe(true);
    expect(backend.available?.()).toBe(true);
    expect(backend.get("ai.apiKey.a")).toBe("");
  });

  it("proves a write by reading it from the phone, not from memory", async () => {
    const { plugin } = fakePlugin();
    const backend = createNativeSecretsBackend(plugin, legacyStore().store);
    await backend.ready;

    expect(await backend.writeVerified?.("a", "1")).toBe(true);

    vi.mocked(plugin.write).mockRejectedValueOnce(new Error("disk full"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await backend.writeVerified?.("b", "2")).toBe(false);
  });

  it("does not trust the store when the first read throws", async () => {
    const { plugin } = fakePlugin();
    vi.mocked(plugin.readAll).mockRejectedValueOnce(new Error("no plugin"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const backend = createNativeSecretsBackend(plugin, legacyStore().store);
    await backend.ready;

    expect(backend.available?.()).toBe(false);
  });

  it("is available again once a later read succeeds", async () => {
    const { plugin } = fakePlugin({ a: "1" });
    vi.mocked(plugin.readAll).mockRejectedValueOnce(new Error("no plugin"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const backend = createNativeSecretsBackend(plugin, legacyStore().store);
    await backend.ready;
    expect(backend.available?.()).toBe(false);

    await backend.unlock("test");

    expect(backend.available?.()).toBe(true);
    expect(backend.get("a")).toBe("1");
  });

  it("keeps the old copy until the phone has stored the new one", async () => {
    const { plugin } = fakePlugin();
    const legacy = legacyStore({ a: "old" });
    const backend = createNativeSecretsBackend(plugin, legacy.store);
    await backend.ready;
    vi.spyOn(console, "error").mockImplementation(() => {});

    vi.mocked(plugin.write).mockRejectedValueOnce(new Error("disk full"));
    backend.set("a", "new");
    await vi.waitFor(() => expect(plugin.write).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(legacy.data.get("a")).toBe("old");

    backend.set("a", "newer");
    await vi.waitFor(() => expect(legacy.data.has("a")).toBe(false));
  });

  it("reports a failed verified write as not saved", async () => {
    const { plugin } = fakePlugin();
    const backend = createNativeSecretsBackend(plugin, legacyStore().store);
    await backend.ready;
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(plugin.write).mockRejectedValueOnce(new Error("disk full"));

    expect(await backend.writeVerified?.("a", "v")).toBe(false);
  });
});
