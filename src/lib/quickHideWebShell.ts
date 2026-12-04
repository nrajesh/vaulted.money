import type { QuickHideShell } from "@/lib/quickHide";
import {
  checkPasskey,
  createPasskey,
  loadPasskey,
  passkeysSupported,
  savePasskey,
  type PasskeyRecord,
} from "@/lib/quickHidePasskey";

/** The browser passkey calls, replaceable in tests. */
export interface PasskeyDeps {
  supported: () => Promise<boolean>;
  create: () => Promise<PasskeyRecord | null>;
  check: (record: PasskeyRecord) => Promise<boolean>;
}

export const browserPasskeys: PasskeyDeps = {
  supported: passkeysSupported,
  create: () => createPasskey("Vaulted Money quick hide"),
  check: (record) => checkPasskey(record),
};

export const HIDDEN_KEY = "vm.quickHide.hidden";

/**
 * Quick hide for the website: the hidden state lives in localStorage, so it
 * survives a reload and every open tab of the site follows it. Unlocking is a
 * click until a passkey is set up (see quickHidePasskey.ts).
 */
export const createWebShell = (
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  /** Calls back when another tab changes the storage key. */
  onStorageChange: (listener: (key: string | null) => void) => () => void,
  passkeys: PasskeyDeps = browserPasskeys,
): QuickHideShell => {
  const read = () => {
    try {
      return storage.getItem(HIDDEN_KEY) === "1";
    } catch {
      return false;
    }
  };
  const write = (hidden: boolean) => {
    try {
      if (hidden) storage.setItem(HIDDEN_KEY, "1");
      else storage.removeItem(HIDDEN_KEY);
    } catch {
      // Storage blocked: the cover still works until the page closes.
    }
  };
  /**
   * The passkey counts only if this browser can use it right now. If it
   * cannot, unlocking falls back to a click, so a passkey that went away
   * never shuts the person out of their own books.
   */
  const usablePasskey = async () => {
    const record = loadPasskey(storage);
    return record && (await passkeys.supported()) ? record : null;
  };
  return {
    unlockMethod: async () => ((await usablePasskey()) ? "passkey" : "click"),
    readHidden: async () => read(),
    setHidden: write,
    unlock: async () => {
      const record = await usablePasskey();
      if (record && !(await passkeys.check(record))) {
        // Cancelled, timed out or gone: the browser does not say which.
        return "failed";
      }
      write(false);
      return "ok";
    },
    unlockWithout: async () => {
      savePasskey(storage, null);
      write(false);
    },
    passkey: {
      status: async () =>
        !(await passkeys.supported())
          ? "unavailable"
          : loadPasskey(storage)
            ? "set"
            : "none",
      setUp: async () => {
        const record = await passkeys.create();
        if (!record) return false;
        savePasskey(storage, record);
        return true;
      },
      remove: async () => savePasskey(storage, null),
    },
    onHiddenChange: (listener) =>
      onStorageChange((key) => {
        if (key === HIDDEN_KEY || key === null) listener(read());
      }),
  };
};
