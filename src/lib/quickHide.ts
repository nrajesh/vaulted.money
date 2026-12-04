import { useSyncExternalStore } from "react";
import { LOCK_TIMEOUT_CHOICES, type LockTimeoutMinutes } from "@/lib/appLock";

/*
 * Quick hide on desktop and the website (phase 1 of specs/035, second part).
 *
 * A privacy screen: one press covers the whole app, and only unlocking asks
 * for anything. It stops someone looking at, or sitting at, an unlocked
 * computer. It does not encrypt the books.
 *
 * What would unlock is decided when the cover is shown, never when hiding.
 * If that method stops working, the person is never shut out of their own
 * data. With Touch ID, a failed attempt (not a cancelled one) offers to unlock
 * without it. With the website passkey, the browser cannot tell a cancelled
 * prompt from a deleted passkey, so the way past is a recovery code made when
 * the passkey was set up: a stranger at the screen has no such code.
 *
 * The controller is plain TypeScript with its collaborators passed in, so the
 * rules are tested without a browser or Electron. Each shell (the website,
 * the desktop app) supplies a `QuickHideShell`.
 */

export const IDLE_CHOICES = LOCK_TIMEOUT_CHOICES;
export type IdleMinutes = LockTimeoutMinutes;

/** `biometric` is Touch ID on a Mac; `passkey` is the website's own passkey. */
export type UnlockMethod = "biometric" | "passkey" | "click";
export type UnlockOutcome = "ok" | "cancelled" | "failed";

/** Whether the website can offer a passkey, and whether one is set. */
export type PasskeyStatus = "unavailable" | "none" | "set";

export interface QuickHideShell {
  /** What would unlock right now. Asked when the cover is shown. */
  unlockMethod(): Promise<UnlockMethod>;
  readHidden(): Promise<boolean>;
  /** Hide is instant and never asks. The shell remembers it across restarts. */
  setHidden(hidden: boolean): void;
  /** Asks for the unlock method. On "ok" the shell clears the hidden state. */
  unlock(): Promise<UnlockOutcome>;
  /**
   * The way past a method that stopped working. Clears the hidden state.
   * Desktop only (Touch ID); the website's passkey has `passkey.recover`.
   */
  unlockWithout?(): Promise<void>;
  /** The hidden state changed somewhere else (menu, tray, another tab). */
  onHiddenChange(listener: (hidden: boolean) => void): () => void;
  /** The website passkey; absent on desktop. */
  passkey?: {
    status(): Promise<PasskeyStatus>;
    /**
     * Makes the passkey (asks for the fingerprint, face or PIN). Resolves to
     * the recovery code, which is shown once, or null if nothing was set up.
     */
    setUp(): Promise<string | null>;
    remove(): Promise<void>;
    /**
     * Checks a recovery code. If it is right, turns the passkey off, clears
     * the hidden state and resolves true.
     */
    recover(code: string): Promise<boolean>;
  };
}

export interface QuickHideDeps {
  shell: QuickHideShell;
  storage: Pick<Storage, "getItem" | "setItem">;
  now: () => number;
  /** The window lost focus, was minimised or its tab went to the background. */
  onLeave: (listener: () => void) => () => void;
  /** The window came back to the front. */
  onReturn: (listener: () => void) => () => void;
  /** Any key press, click or pointer move. */
  onActivity: (listener: () => void) => () => void;
  /** Calls `task` every `ms` until the returned function is called. */
  every: (task: () => void, ms: number) => () => void;
}

export interface QuickHideSnapshot {
  /** Desktop and website only; false on the phones and in tests without one. */
  supported: boolean;
  loaded: boolean;
  hidden: boolean;
  /** Hide when the window loses focus or is minimised. */
  hideOnBlur: boolean;
  /** Hide after this many idle minutes; 0 is never. */
  idleMinutes: IdleMinutes | 0;
  method: UnlockMethod;
  passkey: PasskeyStatus;
  busy: boolean;
  /** The last unlock attempt failed (not cancelled). */
  failedToUnlock: boolean;
}

const unsupported: QuickHideSnapshot = {
  supported: false,
  loaded: true,
  hidden: false,
  hideOnBlur: false,
  idleMinutes: 0,
  method: "click",
  passkey: "unavailable",
  busy: false,
  failedToUnlock: false,
};

const BLUR_KEY = "vm.quickHide.onBlur";
const IDLE_KEY = "vm.quickHide.idleMinutes";
/** How often the idle clock is checked (timers are throttled in the background). */
const IDLE_CHECK_MS = 15_000;

const readIdle = (storage: QuickHideDeps["storage"]): IdleMinutes | 0 => {
  try {
    const value = Number(storage.getItem(IDLE_KEY));
    if ((IDLE_CHOICES as readonly number[]).includes(value)) {
      return value as IdleMinutes;
    }
  } catch {
    // Storage blocked: never hide on idle.
  }
  return 0;
};

const readBlur = (storage: QuickHideDeps["storage"]): boolean => {
  try {
    return storage.getItem(BLUR_KEY) === "1";
  } catch {
    return false;
  }
};

const writeSetting = (
  storage: QuickHideDeps["storage"],
  key: string,
  value: string,
) => {
  try {
    storage.setItem(key, value);
  } catch {
    // Storage blocked: the choice lasts until the app closes.
  }
};

export class QuickHideController {
  private snapshot: QuickHideSnapshot;
  private listeners = new Set<() => void>();
  private lastActivity: number;
  private paused = 0;
  private unlocking = false;
  private stops: Array<() => void> = [];
  readonly ready: Promise<void>;

  constructor(private readonly deps: QuickHideDeps) {
    this.lastActivity = deps.now();
    this.snapshot = {
      supported: true,
      loaded: false,
      hidden: false,
      hideOnBlur: readBlur(deps.storage),
      idleMinutes: readIdle(deps.storage),
      method: "click",
      passkey: "unavailable",
      busy: false,
      failedToUnlock: false,
    };
    this.stops.push(
      deps.shell.onHiddenChange((hidden) => this.setHiddenFromOutside(hidden)),
      deps.onLeave(() => this.leave()),
      deps.onReturn(() => this.checkIdle()),
      deps.onActivity(() => {
        this.lastActivity = deps.now();
      }),
      deps.every(() => this.checkIdle(), IDLE_CHECK_MS),
    );
    // The first screen waits only for the hidden flag. What would unlock, and
    // whether a passkey exists, are worked out in the background.
    this.ready = deps.shell.readHidden().then((hidden) => {
      this.update({ hidden, loaded: true });
      void this.refreshPasskey();
      void this.refreshMethod();
    });
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  dispose() {
    this.stops.forEach((stop) => stop());
    this.stops = [];
  }

  private update(changes: Partial<QuickHideSnapshot>) {
    this.snapshot = { ...this.snapshot, ...changes };
    this.listeners.forEach((listener) => listener());
  }

  private async refreshMethod() {
    try {
      this.update({ method: await this.deps.shell.unlockMethod() });
    } catch {
      this.update({ method: "click" });
    }
  }

  private async refreshPasskey() {
    try {
      const status = (await this.deps.shell.passkey?.status()) ?? "unavailable";
      this.update({ passkey: status });
    } catch {
      this.update({ passkey: "unavailable" });
    }
  }

  /**
   * Makes the website passkey. Resolves to the recovery code (show it once),
   * or null when cancelled or not possible.
   */
  async setUpPasskey(): Promise<string | null> {
    const passkey = this.deps.shell.passkey;
    if (!passkey) return null;
    this.update({ busy: true });
    try {
      // The system prompt takes the focus; that must not hide the app.
      const code = await this.withoutHidingOnLeave(() => passkey.setUp());
      await this.refreshPasskey();
      await this.refreshMethod();
      return code;
    } finally {
      this.update({ busy: false });
    }
  }

  async removePasskey() {
    await this.deps.shell.passkey?.remove();
    await this.refreshPasskey();
    await this.refreshMethod();
  }

  private setHiddenFromOutside(hidden: boolean) {
    if (hidden === this.snapshot.hidden) return;
    this.update({ hidden, failedToUnlock: false });
    if (hidden) void this.refreshMethod();
    else this.lastActivity = this.deps.now();
  }

  /** Instant, and never asks. */
  hide() {
    if (this.snapshot.hidden) return;
    this.update({ hidden: true, failedToUnlock: false });
    this.deps.shell.setHidden(true);
    void this.refreshMethod();
  }

  async unlock(): Promise<UnlockOutcome> {
    if (this.unlocking) return "cancelled";
    this.unlocking = true;
    this.update({ busy: true });
    try {
      const outcome = await this.deps.shell.unlock();
      if (outcome === "ok") {
        this.lastActivity = this.deps.now();
        this.update({ hidden: false, failedToUnlock: false });
      } else {
        this.update({ failedToUnlock: outcome === "failed" });
      }
      return outcome;
    } catch (error) {
      console.error("Unlocking quick hide failed", error);
      this.update({ failedToUnlock: true });
      return "failed";
    } finally {
      this.unlocking = false;
      this.update({ busy: false });
    }
  }

  /** Unlocks with the recovery code, which also turns the passkey off. */
  async unlockWithRecoveryCode(code: string): Promise<boolean> {
    const passkey = this.deps.shell.passkey;
    if (!passkey || this.unlocking) return false;
    this.unlocking = true;
    this.update({ busy: true });
    try {
      if (!(await passkey.recover(code))) return false;
      this.lastActivity = this.deps.now();
      this.update({ hidden: false, failedToUnlock: false });
      await this.refreshPasskey();
      await this.refreshMethod();
      return true;
    } catch (error) {
      console.error("Unlocking with the recovery code failed", error);
      return false;
    } finally {
      this.unlocking = false;
      this.update({ busy: false });
    }
  }

  /** The way past Touch ID when it stopped working (desktop). */
  async unlockWithout() {
    await this.deps.shell.unlockWithout?.();
    this.lastActivity = this.deps.now();
    this.update({ hidden: false, failedToUnlock: false });
    await this.refreshPasskey();
    await this.refreshMethod();
  }

  setHideOnBlur(on: boolean) {
    writeSetting(this.deps.storage, BLUR_KEY, on ? "1" : "0");
    this.update({ hideOnBlur: on });
  }

  setIdleMinutes(minutes: IdleMinutes | 0) {
    writeSetting(this.deps.storage, IDLE_KEY, String(minutes));
    this.lastActivity = this.deps.now();
    this.update({ idleMinutes: minutes });
  }

  /**
   * Runs `task` (a file picker, say) without a focus loss hiding the app
   * halfway through it.
   */
  async withoutHidingOnLeave<T>(task: () => Promise<T>): Promise<T> {
    this.paused += 1;
    try {
      return await task();
    } finally {
      this.paused -= 1;
      this.lastActivity = this.deps.now();
    }
  }

  /**
   * For a native picker the page cannot await (an `<input type="file">`):
   * focus loss is ignored until the window comes back, or `maxMs` passes.
   */
  suspendUntilReturn(maxMs = 120_000) {
    this.paused += 1;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      this.paused -= 1;
      this.lastActivity = this.deps.now();
      stop();
      clearTimeout(timer);
    };
    const stop = this.deps.onReturn(release);
    const timer = setTimeout(release, maxMs);
  }

  private leave() {
    if (!this.snapshot.hideOnBlur || this.paused > 0 || this.unlocking) return;
    this.hide();
  }

  /** Compares timestamps, because timers are throttled in the background. */
  private checkIdle() {
    const { idleMinutes, hidden, loaded } = this.snapshot;
    if (!loaded || hidden || idleMinutes === 0 || this.paused > 0) return;
    if (this.deps.now() - this.lastActivity >= idleMinutes * 60_000) {
      this.hide();
    }
  }
}

let running: QuickHideController | null = null;

/** Called once at start-up on desktop and the website. */
export const setRunningQuickHide = (controller: QuickHideController | null) => {
  running = controller;
};

export const getRunningQuickHide = () => running;

const subscribeNothing = () => () => {};

/** The current state; `supported: false` where there is no quick hide. */
export const useQuickHide = (): QuickHideSnapshot & {
  controller: QuickHideController | null;
} => {
  const controller = running;
  const snapshot = useSyncExternalStore(
    controller ? controller.subscribe : subscribeNothing,
    controller ? controller.getSnapshot : () => unsupported,
    () => unsupported,
  );
  return { ...snapshot, controller };
};
