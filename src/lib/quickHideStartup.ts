import { Capacitor } from "@capacitor/core";
import {
  QuickHideController,
  setRunningQuickHide,
  type QuickHideDeps,
} from "@/lib/quickHide";
import { createWebShell } from "@/lib/quickHideWebShell";
import { createDesktopShell } from "@/lib/quickHideDesktopShell";
import { getElectronAPI } from "@/utils/electron";
import i18next from "i18next";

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

/** True for a click on a file input, or on a label that points at one. */
export const opensFilePicker = (target: EventTarget | null): boolean => {
  if (!(target instanceof Element)) return false;
  const input = target.closest("input");
  if (input) return input.type === "file";
  const label = target.closest("label");
  return label?.control instanceof HTMLInputElement
    ? label.control.type === "file"
    : false;
};

/**
 * Desktop and website only: starts quick hide before the first screen, so a
 * page that was hidden when it closed never flashes its content on reload.
 * The phones have the app lock instead and do nothing here.
 */
export const startQuickHide = async (): Promise<void> => {
  if (Capacitor.isNativePlatform()) return;
  const bridge = getElectronAPI()?.quickHide;
  const shell = bridge
    ? createDesktopShell(bridge, () =>
        i18next.t("quickHide.cover.unlockReason", {
          defaultValue: "unlock Vaulted Money",
        }),
      )
    : createWebShell(localStorage, (listener) => {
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
  // A native file picker takes the focus; hiding on focus loss must wait.
  document.addEventListener(
    "click",
    (event) => {
      if (opensFilePicker(event.target)) controller.suspendUntilReturn();
    },
    true,
  );
  await controller.ready;
};
