import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  aiApiKeySecret,
  getSecret,
  localStorageBackend,
  removeSecret,
  secretsReady,
  setSecret,
  setSecretsBackend,
  SYNC_PASSPHRASE_SECRET,
  type SecretsBackend,
} from "./secureSecrets";

describe("secureSecrets on web and desktop", () => {
  beforeEach(() => {
    localStorage.clear();
    setSecretsBackend(localStorageBackend);
  });

  it("keeps the storage keys the app has always used", () => {
    setSecret(aiApiKeySecret("p1"), "key-1");
    setSecret(SYNC_PASSPHRASE_SECRET, "pass");
    expect(localStorage.getItem("vaultedmoney_ai_apiKey_p1")).toBe("key-1");
    expect(localStorage.getItem("vm.sync.passphrase")).toBe("pass");
    expect(getSecret(aiApiKeySecret("p1"))).toBe("key-1");
  });

  it("answers an empty string for a secret that is not set", () => {
    expect(getSecret(aiApiKeySecret("missing"))).toBe("");
  });

  it("removes a secret when it is set to an empty value", () => {
    setSecret(aiApiKeySecret("p1"), "key-1");
    setSecret(aiApiKeySecret("p1"), "");
    expect(localStorage.getItem("vaultedmoney_ai_apiKey_p1")).toBeNull();
  });

  it("moves a pre-rename key to the current name on first read", () => {
    localStorage.setItem("budgetit_ai_apiKey_p1", "old");
    expect(getSecret(aiApiKeySecret("p1"))).toBe("old");
    expect(localStorage.getItem("vaultedmoney_ai_apiKey_p1")).toBe("old");
    expect(localStorage.getItem("budgetit_ai_apiKey_p1")).toBeNull();
  });

  it("removes both the current and the pre-rename copy", () => {
    localStorage.setItem("budgetit_ai_apiKey_p1", "old");
    localStorage.setItem("vaultedmoney_ai_apiKey_p1", "new");
    removeSecret(aiApiKeySecret("p1"));
    expect(localStorage.getItem("budgetit_ai_apiKey_p1")).toBeNull();
    expect(localStorage.getItem("vaultedmoney_ai_apiKey_p1")).toBeNull();
  });

  it("is ready at once", async () => {
    await expect(secretsReady()).resolves.toBeUndefined();
  });
});

describe("secureSecrets with another backend", () => {
  afterEach(() => setSecretsBackend(localStorageBackend));

  it("sends every read and write to the chosen backend and waits for it", async () => {
    const store = new Map<string, string>();
    let release: () => void = () => {};
    const backend: SecretsBackend = {
      get: (name) => store.get(name) ?? "",
      set: (name, value) => void store.set(name, value),
      remove: (name) => void store.delete(name),
      ready: new Promise<void>((resolve) => {
        release = resolve;
      }),
    };
    setSecretsBackend(backend);
    let ready = false;
    void secretsReady().then(() => {
      ready = true;
    });
    await Promise.resolve();
    expect(ready).toBe(false);
    release();
    await secretsReady();

    setSecret(aiApiKeySecret("p1"), "key-1");
    expect(store.get("ai.apiKey.p1")).toBe("key-1");
    expect(localStorage.getItem("vaultedmoney_ai_apiKey_p1")).toBeNull();
    removeSecret(aiApiKeySecret("p1"));
    expect(getSecret(aiApiKeySecret("p1"))).toBe("");
  });
});
