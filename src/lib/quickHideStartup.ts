import { Capacitor } from "@capacitor/core";
import {
  QuickHideController,
  setRunningQuickHide,
  type QuickHideDeps,
} from "@/lib/quickHide";
import { createWebShell } from "@/lib/quickHideWebShell";

/** The browser events the controller listens to. */
export const browserEvents = (): Pick<
  QuickHideDeps,
  "onLeave" | "onReturn" | "onActivity" | "every"
> => {
  const listen = (
    target: Window | Document,
    names: string[],
    listener: () => void,
  ) => {
    names.forEach((name) => target.addEventListener(name, listener, true));
    return () =>
      names.forEach((name) => target.removeEventListener(name, listener, true));
  };
  return {
    onLeave: (listener) => {
      const stopBlur = listen(window, ["blur"], listener);
      const stopHidden = listen(document, ["visibilitychange"], () => {
        if (document.visibilityState === "hidden") listener();
      });
      return () => {
        stopBlur();
        stopHidden();
      };
    },
    onReturn: (listener) => {
      const stopFocus = listen(window, ["focus"], listener);
      const stopVisible = listen(document, ["visibilitychange"], () => {
        if (document.visibilityState === "visible") listener();
      });
      return () => {
        stopFocus();
        stopVisible();
      };
    },
    onActivity: (listener) =>
      listen(
        window,
        ["keydown", "pointerdown", "pointermove", "wheel"],
        listener,
      ),
    every: (task, ms) => {
      const id = window.setInterval(task, ms);
      return () => window.clearInterval(id);
    },
  };
};

/**
 * Desktop and website only: starts quick hide before the first screen, so a
 * page that was hidden when it closed never flashes its content on reload.
 * The phones have the app lock instead and do nothing here.
 */
export const startQuickHide = async (): Promise<void> => {
  if (Capacitor.isNativePlatform()) return;
  const shell = createWebShell(localStorage, (listener) => {
    const handler = (event: StorageEvent) => listener(event.key);
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  });
  const controller = new QuickHideController({
    shell,
    storage: localStorage,
    now: Date.now,
    ...browserEvents(),
  });
  setRunningQuickHide(controller);
  await controller.ready;
};
