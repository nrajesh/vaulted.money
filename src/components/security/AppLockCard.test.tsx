import { afterEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppLockCard } from "@/components/security/AppLockCard";
import { setRunningAppLock } from "@/lib/appLock";
import { startFakeAppLock } from "@/tests/fakeLock";

afterEach(() => setRunningAppLock(null));

describe("AppLockCard", () => {
  it("is not shown where there is no app lock (web, desktop)", () => {
    const { container } = render(<AppLockCard />);

    expect(container).toBeEmptyDOMElement();
  });

  it("is off by default, and turns on after the phone confirms it", async () => {
    const { plugin } = await startFakeAppLock();
    render(<AppLockCard />);
    const toggle = await screen.findByRole("switch", { name: "Lock the app" });
    expect(toggle).not.toBeChecked();
    expect(screen.queryByLabelText("Lock after being away for")).toBeNull();

    await userEvent.click(toggle);

    await waitFor(() => expect(toggle).toBeChecked());
    expect(plugin.setLockRequired).toHaveBeenCalledWith({
      required: true,
      reason: "Confirm it is you to turn on App lock",
    });
    expect(screen.getByLabelText("Lock after being away for")).toBeVisible();
  });

  it("stays off when the confirmation is cancelled", async () => {
    await startFakeAppLock({}, { cancelPrompts: true });
    render(<AppLockCard />);
    const toggle = await screen.findByRole("switch", { name: "Lock the app" });

    await userEvent.click(toggle);

    await waitFor(() => expect(toggle).not.toBeDisabled());
    expect(toggle).not.toBeChecked();
  });

  it("cannot be turned on without a phone passcode, and says why", async () => {
    await startFakeAppLock({ hasPasscode: false });
    render(<AppLockCard />);

    const toggle = await screen.findByRole("switch", { name: "Lock the app" });
    expect(toggle).toBeDisabled();
    expect(
      screen.getByText(
        "Set a passcode in your phone's settings to use App lock.",
      ),
    ).toBeVisible();
  });

  it("says so when the lock was dropped because the passcode was removed", async () => {
    await startFakeAppLock({ lockRequired: true, hasPasscode: false });
    render(<AppLockCard />);

    expect(
      await screen.findByText(
        "App lock was turned off because your phone no longer has a passcode.",
      ),
    ).toBeVisible();
    expect(
      screen.getByText(/Your phone cleared the saved secrets/),
    ).toBeVisible();
  });
});
