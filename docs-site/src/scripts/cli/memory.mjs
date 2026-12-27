/**
 * Where the practice books live: in this page's memory, gone when it closes.
 * Import this before anything from the app, whose database opens on import.
 */
import Dexie from "dexie";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";

const memoryStorage = () => {
  const values = new Map();
  return {
    get length() {
      return values.size;
    },
    key: (i) => [...values.keys()][i] ?? null,
    getItem: (key) => values.get(String(key)) ?? null,
    setItem: (key, value) => void values.set(String(key), String(value)),
    removeItem: (key) => void values.delete(String(key)),
    clear: () => values.clear(),
  };
};

const indexedDB = new IDBFactory();
Dexie.dependencies.indexedDB = indexedDB;
Dexie.dependencies.IDBKeyRange = IDBKeyRange;

/** The app's build fills this in; backups mention it. */
globalThis.__APP_VERSION__ ??= "practice";

/** What src/plugins/vaulted-cli.mjs points the app's code at. */
globalThis.vaultedPractice = {
  localStorage: memoryStorage(),
  sessionStorage: memoryStorage(),
  indexedDB,
  lang: "en",
  fetch: async () => {
    throw new Error("The practice terminal never goes online.");
  },
};
