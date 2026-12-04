import { vi } from "vitest";
import {
  QuickHideController,
  setRunningQuickHide,
  type PasskeyStatus,
  type QuickHideShell,
  type UnlockMethod,
  type UnlockOutcome,
} from "@/lib/quickHide";

/** Hand-driven stand-ins for the window events and the clock. */
export const fakeEnvironment = (start = 1_000_000) => {
  let time = start;
  const leave = new Set<() => void>();
  const back = new Set<() => void>();
  const activity = new Set<() => void>();
  let tick: (() => void) | null = null;
  return {
    now: () => time,
    advance: (ms: number) => {
      time += ms;
    },
    deps: {
      now: () => time,
      onLeave: (l: () => void) => (leave.add(l), () => leave.delete(l)),
      onReturn: (l: () => void) => (back.add(l), () => back.delete(l)),
      onActivity: (l: () => void) => (
        activity.add(l),
        () => activity.delete(l)
      ),
      every: (task: () => void) => {
        tick = task;
        return () => {
          tick = null;
        };
      },
    },
    leaveWindow: () => leave.forEach((l) => l()),
    returnToWindow: () => back.forEach((l) => l()),
    touch: () => activity.forEach((l) => l()),
    runClock: () => tick?.(),
  };
};

/** The recovery code the fake shell accepts. */
export const FAKE_RECOVERY_CODE = "ABCD-EFGH-JKLM-NPQR-STUV";

export const fakeShell = (
  options: {
    hidden?: boolean;
    method?: UnlockMethod;
    outcome?: UnlockOutcome;
    passkey?: PasskeyStatus;
    setUpWorks?: boolean;
  } = {},
) => {
  let passkeyStatus: PasskeyStatus = options.passkey ?? "unavailable";
  let hidden = options.hidden ?? false;
  const listeners = new Set<(hidden: boolean) => void>();
  const shell: QuickHideShell = {
    unlockMethod: vi.fn(async () => options.method ?? "click"),
    readHidden: vi.fn(async () => hidden),
    setHidden: vi.fn((next: boolean) => {
      hidden = next;
    }),
    unlock: vi.fn(async () => {
      const outcome = options.outcome ?? "ok";
      if (outcome === "ok") hidden = false;
      return outcome;
    }),
    unlockWithout: vi.fn(async () => {
      hidden = false;
    }),
    passkey:
      options.passkey === undefined
        ? undefined
        : {
            status: vi.fn(async () => passkeyStatus),
            setUp: vi.fn(async () => {
              if (options.setUpWorks === false) return null;
              passkeyStatus = "set";
              return FAKE_RECOVERY_CODE;
            }),
            remove: vi.fn(async () => {
              passkeyStatus = "none";
            }),
            recover: vi.fn(async (code: string) => {
              if (code.trim() !== FAKE_RECOVERY_CODE) return false;
              passkeyStatus = "none";
              hidden = false;
              return true;
            }),
          },
    onHiddenChange: (listener) => (
      listeners.add(listener),
      () => listeners.delete(listener)
    ),
  };
  return {
    shell,
    isHidden: () => hidden,
    /** The state changed somewhere else (menu, tray, another tab). */
    changeElsewhere: (next: boolean) => {
      hidden = next;
      listeners.forEach((l) => l(next));
    },
  };
};

export const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
};

/**
 * A running quick hide with fakes, for component tests.
 * Call `setRunningQuickHide(null)` in `afterEach`.
 */
export const startFakeQuickHide = async (
  shellOptions: Parameters<typeof fakeShell>[0] = {},
) => {
  const environment = fakeEnvironment();
  const fake = fakeShell(shellOptions);
  const controller = new QuickHideController({
    shell: fake.shell,
    storage: memoryStorage(),
    ...environment.deps,
  });
  setRunningQuickHide(controller);
  await controller.ready;
  return { controller, environment, ...fake };
};
