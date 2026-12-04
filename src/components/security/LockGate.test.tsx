import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LockGate } from "@/components/security/LockGate";
import { setRunningAppLock } from "@/lib/appLock";
import { startFakeAppLock } from "@/tests/fakeLock";

afterEach(() => setRunningAppLock(null));

const renderGate = () =>
  render(
    <LockGate>
      <button type="button">Budget total</button>
    </LockGate>,
  );

describe("LockGate", () => {
  it("shows the app as it is where there is no app lock (web, desktop)", () => {
    renderGate();

    expect(screen.getByRole("button", { name: "Budget total" })).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the app when the lock is off", async () => {
    await startFakeAppLock();
    renderGate();

    expect(screen.getByRole("button", { name: "Budget total" })).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("hides and disables the app behind the lock screen while locked", async () => {
    // The prompt is cancelled, so the lock screen stays up.
    await startFakeAppLock({ lockRequired: true }, { cancelPrompts: true });
    renderGate();

    const dialog = await screen.findByRole("dialog", {
      name: "Vaulted Money is locked",
    });
    expect(dialog).toBeVisible();
    // Hidden from sight, focus and screen readers, but still mounted.
    expect(
      screen.getByText("Budget total", { selector: "button" }),
    ).not.toBeVisible();
    expect(screen.getByText("Budget total").closest("[inert]")).not.toBeNull();
  });

  it("asks the phone to unlock once on its own, and again from the button", async () => {
    const { plugin } = await startFakeAppLock(
      { lockRequired: true },
      { cancelPrompts: true },
    );
    renderGate();

    await waitFor(() =>
      expect(
        vi
          .mocked(plugin.readAll)
          .mock.calls.filter(([options]) => options.prompt),
      ).toHaveLength(1),
    );

    await userEvent.click(screen.getByRole("button", { name: "Unlock" }));

    await waitFor(() =>
      expect(
        vi
          .mocked(plugin.readAll)
          .mock.calls.filter(([options]) => options.prompt),
      ).toHaveLength(2),
    );
  });

  it("opens the app when the phone confirms it is you", async () => {
    await startFakeAppLock({ lockRequired: true });
    renderGate();

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("button", { name: "Budget total" })).toBeVisible();
  });
});
