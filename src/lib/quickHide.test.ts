import { describe, expect, it, vi } from "vitest";
import { QuickHideController } from "@/lib/quickHide";
import {
  FAKE_RECOVERY_CODE,
  fakeEnvironment,
  fakeShell,
  memoryStorage,
} from "@/tests/fakeQuickHide";

const start = async (
  shellOptions: Parameters<typeof fakeShell>[0] = {},
  storage = memoryStorage(),
) => {
  const environment = fakeEnvironment();
  const fake = fakeShell(shellOptions);
  const controller = new QuickHideController({
    shell: fake.shell,
    storage,
    ...environment.deps,
  });
  await controller.ready;
  return { controller, environment, storage, ...fake };
};

describe("quick hide controller", () => {
  it("starts hidden when it was hidden at the last close", async () => {
    const { controller } = await start({ hidden: true, method: "passkey" });
    expect(controller.getSnapshot()).toMatchObject({
      loaded: true,
      hidden: true,
      method: "passkey",
    });
  });

  it("hides at once without asking, and tells the shell", async () => {
    const { controller, shell } = await start();
    controller.hide();
    expect(controller.getSnapshot().hidden).toBe(true);
    expect(shell.setHidden).toHaveBeenCalledWith(true);
    expect(shell.unlock).not.toHaveBeenCalled();
  });

  it("works out the unlock method at start and again every time the cover appears", async () => {
    const { controller, shell } = await start({ method: "biometric" });
    await vi.waitFor(() =>
      expect(controller.getSnapshot().method).toBe("biometric"),
    );
    vi.mocked(shell.unlockMethod).mockClear();
    controller.hide();
    await vi.waitFor(() => expect(shell.unlockMethod).toHaveBeenCalledTimes(1));
  });

  it("does not make the first screen wait for passkey or method detection", async () => {
    const environment = fakeEnvironment();
    const fake = fakeShell({ passkey: "none" });
    vi.mocked(fake.shell.passkey!.status).mockReturnValue(
      new Promise(() => {}),
    );
    vi.mocked(fake.shell.unlockMethod).mockReturnValue(new Promise(() => {}));
    const controller = new QuickHideController({
      shell: fake.shell,
      storage: memoryStorage(),
      ...environment.deps,
    });
    await controller.ready;
    expect(controller.getSnapshot().loaded).toBe(true);
  });

  it("does not hide when the system passkey prompt takes the focus", async () => {
    const { controller, environment, shell } = await start({
      passkey: "none",
    });
    controller.setHideOnBlur(true);
    vi.mocked(shell.passkey!.setUp).mockImplementationOnce(async () => {
      environment.leaveWindow();
      return FAKE_RECOVERY_CODE;
    });
    await controller.setUpPasskey();
    expect(controller.getSnapshot().hidden).toBe(false);
  });

  it("shows the app again after a good unlock", async () => {
    const { controller } = await start({ hidden: true });
    expect(await controller.unlock()).toBe("ok");
    expect(controller.getSnapshot()).toMatchObject({
      hidden: false,
      busy: false,
    });
  });

  it("stays hidden after a cancel, without calling it a failure", async () => {
    const { controller } = await start({ hidden: true, outcome: "cancelled" });
    expect(await controller.unlock()).toBe("cancelled");
    expect(controller.getSnapshot()).toMatchObject({
      hidden: true,
      failedToUnlock: false,
    });
  });

  it("stays hidden after a failure and says so", async () => {
    const { controller } = await start({
      hidden: true,
      method: "passkey",
      outcome: "failed",
    });
    expect(await controller.unlock()).toBe("failed");
    expect(controller.getSnapshot()).toMatchObject({
      hidden: true,
      failedToUnlock: true,
    });
  });

  it("treats a thrown unlock as a failure", async () => {
    const { controller, shell } = await start({ hidden: true });
    vi.mocked(shell.unlock).mockRejectedValueOnce(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await controller.unlock()).toBe("failed");
    expect(controller.getSnapshot().failedToUnlock).toBe(true);
  });

  it("lets the person past Touch ID when it stopped working", async () => {
    const { controller, shell } = await start({
      hidden: true,
      method: "biometric",
      outcome: "failed",
    });
    await controller.unlock();
    await controller.unlockWithout();
    expect(shell.unlockWithout).toHaveBeenCalled();
    expect(controller.getSnapshot()).toMatchObject({
      hidden: false,
      failedToUnlock: false,
    });
  });

  it("follows a change made elsewhere (menu, tray, another tab)", async () => {
    const { controller, changeElsewhere } = await start();
    changeElsewhere(true);
    expect(controller.getSnapshot().hidden).toBe(true);
    changeElsewhere(false);
    expect(controller.getSnapshot().hidden).toBe(false);
  });

  describe("hide on focus loss", () => {
    it("does nothing while the setting is off", async () => {
      const { controller, environment } = await start();
      environment.leaveWindow();
      expect(controller.getSnapshot().hidden).toBe(false);
    });

    it("hides when the window is left, once switched on", async () => {
      const { controller, environment, storage } = await start();
      controller.setHideOnBlur(true);
      expect(storage.getItem("vm.quickHide.onBlur")).toBe("1");
      environment.leaveWindow();
      expect(controller.getSnapshot().hidden).toBe(true);
    });

    it("ignores a focus loss while a file picker is open", async () => {
      const { controller, environment } = await start();
      controller.setHideOnBlur(true);
      await controller.withoutHidingOnLeave(async () => {
        environment.leaveWindow();
        expect(controller.getSnapshot().hidden).toBe(false);
      });
      environment.leaveWindow();
      expect(controller.getSnapshot().hidden).toBe(true);
    });

    it("waits for the window to come back after a native picker opens", async () => {
      const { controller, environment } = await start();
      controller.setHideOnBlur(true);
      controller.suspendUntilReturn();
      environment.leaveWindow();
      expect(controller.getSnapshot().hidden).toBe(false);
      environment.returnToWindow();
      environment.leaveWindow();
      expect(controller.getSnapshot().hidden).toBe(true);
    });

    it("ignores the focus loss the unlock prompt itself causes", async () => {
      const { controller, environment, shell } = await start({
        hidden: true,
      });
      controller.setHideOnBlur(true);
      vi.mocked(shell.unlock).mockImplementationOnce(async () => {
        environment.leaveWindow();
        return "ok";
      });
      await controller.unlock();
      expect(controller.getSnapshot().hidden).toBe(false);
    });

    it("remembers the setting for the next start", async () => {
      const first = await start();
      first.controller.setHideOnBlur(true);
      const second = await start({}, first.storage);
      expect(second.controller.getSnapshot().hideOnBlur).toBe(true);
    });
  });

  describe("hide when idle", () => {
    it("hides once the idle time has passed", async () => {
      const { controller, environment } = await start();
      controller.setIdleMinutes(2);
      environment.advance(119_000);
      environment.runClock();
      expect(controller.getSnapshot().hidden).toBe(false);
      environment.advance(2_000);
      environment.runClock();
      expect(controller.getSnapshot().hidden).toBe(true);
    });

    it("counts activity as not idle", async () => {
      const { controller, environment } = await start();
      controller.setIdleMinutes(2);
      environment.advance(100_000);
      environment.touch();
      environment.advance(100_000);
      environment.runClock();
      expect(controller.getSnapshot().hidden).toBe(false);
    });

    it("compares timestamps when the window returns, because timers are throttled", async () => {
      const { controller, environment } = await start();
      controller.setIdleMinutes(5);
      environment.advance(6 * 60_000);
      environment.returnToWindow();
      expect(controller.getSnapshot().hidden).toBe(true);
    });

    it("never hides when set to never", async () => {
      const { controller, environment } = await start();
      controller.setIdleMinutes(0);
      environment.advance(10 * 60 * 60_000);
      environment.runClock();
      expect(controller.getSnapshot().hidden).toBe(false);
    });

    it("starts a fresh idle clock after unlocking", async () => {
      const { controller, environment } = await start({ hidden: true });
      controller.setIdleMinutes(2);
      environment.advance(10 * 60_000);
      await controller.unlock();
      environment.runClock();
      expect(controller.getSnapshot().hidden).toBe(false);
    });
  });

  it("stops listening when disposed", async () => {
    const { controller, environment } = await start();
    controller.setHideOnBlur(true);
    controller.dispose();
    environment.leaveWindow();
    expect(controller.getSnapshot().hidden).toBe(false);
  });

  describe("passkey (website)", () => {
    it("is unavailable where the shell has none (desktop)", async () => {
      const { controller } = await start();
      expect(controller.getSnapshot().passkey).toBe("unavailable");
      expect(await controller.setUpPasskey()).toBeNull();
    });

    it("sets up and removes a passkey, and the unlock method follows", async () => {
      const { controller, shell } = await start({ passkey: "none" });
      expect(controller.getSnapshot().passkey).toBe("none");
      expect(await controller.setUpPasskey()).toBe(FAKE_RECOVERY_CODE);
      expect(controller.getSnapshot().passkey).toBe("set");
      await controller.removePasskey();
      expect(controller.getSnapshot().passkey).toBe("none");
      expect(shell.passkey?.remove).toHaveBeenCalled();
    });

    it("says so when the passkey was not set up", async () => {
      const { controller } = await start({
        passkey: "none",
        setUpWorks: false,
      });
      expect(await controller.setUpPasskey()).toBeNull();
      expect(controller.getSnapshot().passkey).toBe("none");
    });

    it("unlocks with the recovery code, which turns the passkey off", async () => {
      const { controller } = await start({
        hidden: true,
        passkey: "set",
        method: "passkey",
        outcome: "failed",
      });
      await controller.unlock();
      expect(await controller.unlockWithRecoveryCode(FAKE_RECOVERY_CODE)).toBe(
        true,
      );
      expect(controller.getSnapshot()).toMatchObject({
        hidden: false,
        passkey: "none",
        failedToUnlock: false,
        busy: false,
      });
    });

    it("stays hidden on a wrong recovery code", async () => {
      const { controller } = await start({
        hidden: true,
        passkey: "set",
        method: "passkey",
        outcome: "failed",
      });
      await controller.unlock();
      expect(await controller.unlockWithRecoveryCode("WRONG-CODE")).toBe(false);
      expect(controller.getSnapshot()).toMatchObject({
        hidden: true,
        passkey: "set",
        failedToUnlock: true,
        busy: false,
      });
    });

    it("has no recovery code to take where there is no passkey", async () => {
      const { controller } = await start({ hidden: true });
      expect(await controller.unlockWithRecoveryCode(FAKE_RECOVERY_CODE)).toBe(
        false,
      );
      expect(controller.getSnapshot().hidden).toBe(true);
    });
  });
});
