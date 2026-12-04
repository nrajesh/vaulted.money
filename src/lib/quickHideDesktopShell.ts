import type { QuickHideShell } from "@/lib/quickHide";
import type { ElectronQuickHide } from "@/utils/electron";

/**
 * Quick hide inside the desktop app. The main process owns the hidden state
 * (the Local API answers 423 while it is on) and asks for Touch ID; this
 * only forwards. `unlockReason` is what the Touch ID sheet says.
 */
export const createDesktopShell = (
  bridge: ElectronQuickHide,
  unlockReason: () => string,
): QuickHideShell => ({
  unlockMethod: async () => bridge.method(),
  readHidden: async () => (await bridge.read()).hidden,
  setHidden: (hidden) => {
    // The page may only ask to hide; showing again goes through unlock.
    if (hidden) void bridge.hide();
  },
  unlock: () => bridge.unlock(unlockReason()),
  unlockWithout: () => bridge.unlockWithout(),
  onHiddenChange: (listener) => bridge.onChange(listener),
});
