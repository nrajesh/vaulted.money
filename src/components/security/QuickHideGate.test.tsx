import { afterEach, describe, expect, it } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import userEvent from "@testing-library/user-event";
import { QuickHideGate } from "@/components/security/QuickHideGate";
import { QuickHideButton } from "@/components/security/QuickHideButton";
import { QuickHideCard } from "@/components/security/QuickHideCard";
import { setRunningQuickHide } from "@/lib/quickHide";
import { startFakeQuickHide } from "@/tests/fakeQuickHide";

afterEach(() => setRunningQuickHide(null));

const renderGate = () =>
  render(
    <QuickHideGate>
      <button type="button">Budget total</button>
      <QuickHideButton />
    </QuickHideGate>,
  );

describe("QuickHideGate", () => {
  it("shows the app as it is on the phones, where there is no quick hide", () => {
    renderGate();
    expect(screen.getByRole("button", { name: "Budget total" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Hide the app" })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("covers the app at once when the top-bar button is pressed", async () => {
    await startFakeQuickHide();
    renderGate();

    await userEvent.click(screen.getByRole("button", { name: "Hide the app" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Vaulted Money is hidden",
    });
    expect(dialog).toBeVisible();
    // Hidden and inert, but still mounted: backups and the API keep running.
    expect(screen.queryByRole("button", { name: "Budget total" })).toBeNull();
    const app = screen.getByText("Budget total").closest("[inert]");
    expect(app).not.toBeNull();
    expect(app).not.toBeVisible();
  });

  it("starts covered when it was hidden at the last close, and never asks by itself", async () => {
    const { shell } = await startFakeQuickHide({ hidden: true });
    renderGate();

    expect(
      await screen.findByRole("dialog", { name: "Vaulted Money is hidden" }),
    ).toBeVisible();
    expect(shell.unlock).not.toHaveBeenCalled();
  });

  it("shows the app again after Unlock", async () => {
    await startFakeQuickHide({ hidden: true });
    renderGate();

    await userEvent.click(
      await screen.findByRole("button", { name: "Unlock" }),
    );

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("button", { name: "Budget total" })).toBeVisible();
  });

  it("names the unlock method on the cover", async () => {
    await startFakeQuickHide({ hidden: true, method: "biometric" });
    renderGate();
    expect(
      await screen.findByText("Use Touch ID to show your books again."),
    ).toBeVisible();
  });

  it("offers a way past a failed method, and says what it turns off", async () => {
    await startFakeQuickHide({
      hidden: true,
      method: "passkey",
      outcome: "failed",
    });
    renderGate();

    expect(screen.queryByRole("button", { name: /Unlock without/ })).toBeNull();
    await userEvent.click(
      await screen.findByRole("button", { name: "Unlock" }),
    );

    const way = await screen.findByRole("button", {
      name: "Unlock without the passkey",
    });
    expect(
      screen.getByText(/turns the passkey off for quick hide/),
    ).toBeVisible();
    await userEvent.click(way);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("does not offer a way past when unlocking is only a click", async () => {
    await startFakeQuickHide({
      hidden: true,
      method: "click",
      outcome: "failed",
    });
    renderGate();
    await userEvent.click(
      await screen.findByRole("button", { name: "Unlock" }),
    );
    await screen.findByText("Could not unlock. Try again.");
    expect(screen.queryByRole("button", { name: /Unlock without/ })).toBeNull();
  });

  it("covers the app when it is hidden from the menu or another tab", async () => {
    const { changeElsewhere } = await startFakeQuickHide();
    renderGate();
    act(() => changeElsewhere(true));
    expect(
      await screen.findByRole("dialog", { name: "Vaulted Money is hidden" }),
    ).toBeVisible();
  });
});

describe("QuickHideGate with a dialog open", () => {
  it("can still be unlocked, and hides the dialog and its toasts too", async () => {
    const { controller } = await startFakeQuickHide();
    render(
      <QuickHideGate>
        <Dialog open>
          <DialogContent>
            <DialogTitle>Delete this budget?</DialogTitle>
            <DialogDescription>Groceries, 450</DialogDescription>
          </DialogContent>
        </Dialog>
      </QuickHideGate>,
    );
    // Radix modals switch pointer events off on the whole page.
    expect(document.body.style.pointerEvents).toBe("none");

    act(() => controller.hide());
    const unlock = await screen.findByRole("button", { name: "Unlock" });

    // The cover is outside the dialog and still clickable (user-event refuses
    // to click through `pointer-events: none`).
    await userEvent.click(unlock);
    await waitFor(() => expect(screen.queryByText("Unlock")).toBeNull());
  });

  it("makes everything else on the page unreachable while hidden", async () => {
    const { controller } = await startFakeQuickHide();
    const stray = document.createElement("div");
    stray.id = "toast-stand-in";
    document.body.appendChild(stray);
    render(<QuickHideGate>app</QuickHideGate>);

    act(() => controller.hide());
    await screen.findByRole("dialog", { name: "Vaulted Money is hidden" });
    expect(stray.hasAttribute("inert")).toBe(true);
    expect(document.body.hasAttribute("data-cover-shown")).toBe(true);

    await userEvent.click(screen.getByRole("button", { name: "Unlock" }));
    await waitFor(() => expect(stray.hasAttribute("inert")).toBe(false));
    expect(document.body.hasAttribute("data-cover-shown")).toBe(false);
    stray.remove();
  });
});

describe("QuickHideCard", () => {
  it("is absent where there is no quick hide", () => {
    const { container } = render(<QuickHideCard />);
    expect(container).toBeEmptyDOMElement();
  });

  it("hides now, and keeps the focus-loss and idle choices", async () => {
    const { controller } = await startFakeQuickHide();
    render(<QuickHideCard />);

    await userEvent.click(screen.getByRole("switch", { name: /loses focus/ }));
    expect(controller.getSnapshot().hideOnBlur).toBe(true);

    await userEvent.click(screen.getByRole("button", { name: "Hide now" }));
    expect(controller.getSnapshot().hidden).toBe(true);
  });

  it("says plainly when unlocking is only a click", async () => {
    await startFakeQuickHide();
    render(<QuickHideCard />);
    expect(
      screen.getByText(/Unlocking is one click, so anyone at this computer/),
    ).toBeVisible();
    expect(screen.getByText(/does not encrypt your books/)).toBeVisible();
  });

  it("sets up and removes the website passkey from the card", async () => {
    await startFakeQuickHide({ passkey: "none" });
    render(<QuickHideCard />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Set up passkey" }),
    );
    expect(
      await screen.findByRole("button", { name: "Remove passkey" }),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: "Remove passkey" }),
    );
    expect(
      await screen.findByRole("button", { name: "Set up passkey" }),
    ).toBeVisible();
  });

  it("shows no passkey section where the browser has none (desktop)", async () => {
    await startFakeQuickHide();
    render(<QuickHideCard />);
    expect(
      screen.queryByText(/passkey/i, { selector: "p.font-medium" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: /passkey/i })).toBeNull();
  });
});
