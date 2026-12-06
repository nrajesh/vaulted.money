import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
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
import { eraseThisBrowser } from "@/lib/quickHideReset";

const clearAllData = vi.fn(async () => {});
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({ clearAllData }),
}));
vi.mock("@/lib/quickHideReset", () => ({
  eraseThisBrowser: vi.fn(async () => {}),
}));

afterEach(() => {
  setRunningQuickHide(null);
  vi.mocked(eraseThisBrowser).mockClear();
});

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

  it("has no button that skips the passkey after a failure", async () => {
    await startFakeQuickHide({
      hidden: true,
      method: "passkey",
      outcome: "failed",
    });
    renderGate();

    await userEvent.click(
      await screen.findByRole("button", { name: "Unlock" }),
    );

    expect(await screen.findByText(/The passkey didn't work/)).toBeVisible();
    // One "try again", not two: the top line goes back to the plain instruction.
    expect(screen.queryByText("Could not unlock. Try again.")).toBeNull();
    expect(screen.getByRole("button", { name: "Unlock" })).toHaveClass("h-11");
    expect(
      screen.getByRole("button", { name: "Erase and start fresh" }),
    ).toHaveClass("min-h-11");
    expect(screen.queryByRole("button", { name: /Unlock without/ })).toBeNull();
    // Unlock stays, so the person can try again.
    expect(screen.getByRole("button", { name: "Unlock" })).toBeEnabled();
  });

  it("erases only when the slider is slid to the end, and can be called off", async () => {
    await startFakeQuickHide({
      hidden: true,
      method: "passkey",
      outcome: "failed",
    });
    renderGate();
    await userEvent.click(
      await screen.findByRole("button", { name: "Unlock" }),
    );

    await userEvent.click(
      await screen.findByRole("button", { name: "Erase and start fresh" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Deletes every book in this browser for good.",
    );
    // There is no button that erases; only the slider does.
    expect(
      screen.queryByRole("button", { name: /erase everything/i }),
    ).toBeNull();
    expect(eraseThisBrowser).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alert")).toBeNull();

    await userEvent.click(
      screen.getByRole("button", { name: "Erase and start fresh" }),
    );
    const slider = screen.getByRole("slider", {
      name: "Slide to erase everything",
    });
    // The keyboard hint belongs to the slider, and is shown only while the
    // slider has keyboard focus (the class does that; touch users never see it).
    const hint = document.getElementById(
      slider.getAttribute("aria-describedby") ?? "",
    );
    expect(hint).toHaveTextContent("Press the right arrow key");
    expect(hint).toHaveClass(
      "hidden",
      "group-has-[:focus-visible]/erase:block",
    );
    // A short slide and a tap do nothing.
    slider.focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(slider).toHaveAttribute("aria-valuenow", "50");
    expect(eraseThisBrowser).not.toHaveBeenCalled();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await waitFor(() => expect(eraseThisBrowser).toHaveBeenCalledTimes(1));
    expect(eraseThisBrowser).toHaveBeenCalledWith({ clearAllData });
  });

  it("erases when slid with a finger, and springs back when let go early", async () => {
    await startFakeQuickHide({
      hidden: true,
      method: "passkey",
      outcome: "failed",
    });
    renderGate();
    await userEvent.click(
      await screen.findByRole("button", { name: "Unlock" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Erase and start fresh" }),
    );
    const slider = screen.getByRole("slider");
    const track = slider.parentElement as HTMLElement;
    // jsdom has no layout: a 300px track with a 48px thumb leaves 252px to slide.
    track.getBoundingClientRect = () => ({ width: 300 }) as DOMRect;
    slider.getBoundingClientRect = () => ({ width: 48 }) as DOMRect;

    fireEvent.pointerDown(slider, { clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(slider, { clientX: 120, pointerId: 1 });
    fireEvent.pointerUp(slider, { clientX: 120, pointerId: 1 });
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    expect(eraseThisBrowser).not.toHaveBeenCalled();

    fireEvent.pointerDown(slider, { clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(slider, { clientX: 400, pointerId: 1 });
    fireEvent.pointerUp(slider, { clientX: 400, pointerId: 1 });
    await waitFor(() => expect(eraseThisBrowser).toHaveBeenCalledTimes(1));
  });

  it("says so when erasing fails, and the slider can be slid again", async () => {
    await startFakeQuickHide({
      hidden: true,
      method: "passkey",
      outcome: "failed",
    });
    vi.mocked(eraseThisBrowser).mockRejectedValueOnce(new Error("locked"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderGate();
    await userEvent.click(
      await screen.findByRole("button", { name: "Unlock" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Erase and start fresh" }),
    );
    screen.getByRole("slider").focus();
    await userEvent.keyboard("{End}");
    expect(
      await screen.findByText("Could not erase. Try again."),
    ).toBeVisible();
    expect(
      screen.getByRole("dialog", { name: "Vaulted Money is hidden" }),
    ).toBeVisible();

    const again = screen.getByRole("slider");
    expect(again).toHaveAttribute("aria-valuenow", "0");
    again.focus();
    await userEvent.keyboard("{End}");
    await waitFor(() => expect(eraseThisBrowser).toHaveBeenCalledTimes(2));
  });

  it("has no way past a failed Touch ID either: only Unlock again", async () => {
    await startFakeQuickHide({
      hidden: true,
      method: "biometric",
      outcome: "failed",
    });
    renderGate();
    await userEvent.click(
      await screen.findByRole("button", { name: "Unlock" }),
    );
    expect(
      await screen.findByText("Could not unlock. Try again."),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /Unlock without/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Erase/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Unlock" })).toBeEnabled();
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
      screen.getByText(/Anyone at this computer can unlock it with one click/),
    ).toBeVisible();
    expect(screen.getByText(/Your data is not encrypted/)).toBeVisible();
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

  it("warns, before the passkey is set up, that losing it means a backup", async () => {
    await startFakeQuickHide({ passkey: "none" });
    render(<QuickHideCard />);
    expect(
      await screen.findByText("If this passkey is lost, restore a backup."),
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
