import type { QuickHideShell } from "@/lib/quickHide";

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
  return {
    unlockMethod: async () => "click",
    readHidden: async () => read(),
    setHidden: write,
    unlock: async () => {
      write(false);
      return "ok";
    },
    unlockWithout: async () => write(false),
    onHiddenChange: (listener) =>
      onStorageChange((key) => {
        if (key === HIDDEN_KEY || key === null) listener(read());
      }),
  };
};
