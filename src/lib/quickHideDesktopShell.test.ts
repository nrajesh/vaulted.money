import { describe, expect, it, vi } from "vitest";
import { createDesktopShell } from "@/lib/quickHideDesktopShell";
import type { ElectronQuickHide } from "@/utils/electron";

const bridge = (overrides: Partial<ElectronQuickHide> = {}) => {
  const listeners = new Set<(hidden: boolean) => void>();
  const api: ElectronQuickHide = {
    read: vi.fn(async () => ({ hidden: true, method: "biometric" as const })),
    method: vi.fn(async () => "biometric" as const),
    hide: vi.fn(async () => {}),
    unlock: vi.fn(async () => "ok" as const),
    unlockWithout: vi.fn(async () => {}),
    onChange: (handler) => (
      listeners.add(handler),
      () => listeners.delete(handler)
    ),
    ...overrides,
  };
  return {
    api,
    fire: (hidden: boolean) => listeners.forEach((l) => l(hidden)),
  };
};

describe("desktop quick hide shell", () => {
  it("reads the state the main process holds", async () => {
    const shell = createDesktopShell(bridge().api, () => "reason");
    expect(await shell.readHidden()).toBe(true);
    expect(await shell.unlockMethod()).toBe("biometric");
  });

  it("asks main to hide, but never to show", () => {
    const { api } = bridge();
    const shell = createDesktopShell(api, () => "reason");
    shell.setHidden(true);
    expect(api.hide).toHaveBeenCalledTimes(1);
    shell.setHidden(false);
    expect(api.hide).toHaveBeenCalledTimes(1);
  });

  it("passes the Touch ID reason, worded when asked", async () => {
    const { api } = bridge();
    let reason = "first";
    const shell = createDesktopShell(api, () => reason);
    reason = "second";
    await shell.unlock();
    expect(api.unlock).toHaveBeenCalledWith("second");
  });

  it("follows hides from the menu and tray", () => {
    const { api, fire } = bridge();
    const seen = vi.fn();
    createDesktopShell(api, () => "r").onHiddenChange(seen);
    fire(true);
    expect(seen).toHaveBeenCalledWith(true);
  });
});
