import { describe, expect, it, vi } from "vitest";
import {
  QuickHideState,
  readStoredHidden,
  type TouchIdPrompt,
} from "./quickHide";

const make = (
  options: {
    stored?: boolean;
    touchId?: TouchIdPrompt | null;
    writeHidden?: (hidden: boolean) => void;
  } = {},
) => {
  const writeHidden = vi.fn(options.writeHidden ?? (() => {}));
  const state = new QuickHideState({
    readHidden: () => options.stored ?? false,
    writeHidden,
    touchId: options.touchId ?? null,
  });
  return { state, writeHidden };
};

const touchId = (prompt: TouchIdPrompt["prompt"], available = true) => ({
  available: () => available,
  prompt: vi.fn(prompt),
});

describe("desktop quick hide state", () => {
  it("starts hidden when it was hidden at the last quit", () => {
    expect(make({ stored: true }).state.isHidden()).toBe(true);
    expect(make().state.isHidden()).toBe(false);
  });

  it("writes the file first when hiding, and last when showing, so a crash errs on hidden", async () => {
    const order: string[] = [];
    const { state } = make({ writeHidden: () => order.push("file") });
    state.onChange(() => order.push("memory"));
    state.hide();
    expect(order).toEqual(["file", "memory"]);
    order.length = 0;
    await state.unlock("x");
    expect(order).toEqual(["memory", "file"]);
  });

  it("stays hidden when the file cannot be written", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { state } = make({
      writeHidden: () => {
        throw new Error("disk full");
      },
    });
    state.hide();
    expect(state.isHidden()).toBe(true);
  });

  it("says nothing twice when hiding while already hidden", () => {
    const { state, writeHidden } = make({ stored: true });
    const seen = vi.fn();
    state.onChange(seen);
    state.hide();
    expect(seen).not.toHaveBeenCalled();
    expect(writeHidden).not.toHaveBeenCalled();
  });

  it("unlocks with a click where the system has no prompt", async () => {
    const { state, writeHidden } = make({ stored: true });
    expect(state.method()).toBe("click");
    expect(await state.unlock("Show it")).toBe("ok");
    expect(state.isHidden()).toBe(false);
    expect(writeHidden).toHaveBeenCalledWith(false);
  });

  it("asks for Touch ID with the reason, then shows the app", async () => {
    const prompt = touchId(async () => {});
    const { state } = make({ stored: true, touchId: prompt });
    expect(state.method()).toBe("biometric");
    expect(await state.unlock("Show Vaulted Money")).toBe("ok");
    expect(prompt.prompt).toHaveBeenCalledWith("Show Vaulted Money");
    expect(state.isHidden()).toBe(false);
  });

  it("stays hidden when Touch ID is dismissed, without calling it a failure", async () => {
    const { state } = make({
      stored: true,
      touchId: touchId(async () => {
        throw new Error("User canceled the authentication");
      }),
    });
    expect(await state.unlock("x")).toBe("cancelled");
    expect(state.isHidden()).toBe(true);
  });

  it("stays hidden and reports a failed Touch ID", async () => {
    const { state } = make({
      stored: true,
      touchId: touchId(async () => {
        throw new Error("Authentication failed");
      }),
    });
    expect(await state.unlock("x")).toBe("failed");
    expect(state.isHidden()).toBe(true);
  });

  it("decides the method when asked: Touch ID that is gone falls back to a click", async () => {
    let available = true;
    const prompt = {
      available: () => available,
      prompt: vi.fn(async () => {}),
    };
    const { state } = make({ stored: true, touchId: prompt });
    expect(state.method()).toBe("biometric");
    available = false;
    expect(state.method()).toBe("click");
    expect(await state.unlock("x")).toBe("ok");
    expect(prompt.prompt).not.toHaveBeenCalled();
  });

  it("stays hidden after a failed Touch ID, and has no way past it", async () => {
    const { state } = make({
      stored: true,
      touchId: touchId(async () => {
        throw new Error("locked out");
      }),
    });
    expect(await state.unlock("unlock")).toBe("failed");
    expect(state.isHidden()).toBe(true);
    expect("unlockWithout" in state).toBe(false);
  });

  it("tells listeners about every change", async () => {
    const { state } = make();
    const seen = vi.fn();
    state.onChange(seen);
    state.hide();
    await state.unlock("x");
    expect(seen.mock.calls).toEqual([[true], [false]]);
  });
});

describe("readStoredHidden", () => {
  const failing = (code: string) => () => {
    throw Object.assign(new Error(code), { code });
  };

  it("opens normally when there is no saved file", () => {
    expect(readStoredHidden(failing("ENOENT"))).toBe(false);
  });

  it("reads what was saved", () => {
    expect(readStoredHidden(() => '{"hidden":true}')).toBe(true);
    expect(readStoredHidden(() => '{"hidden":false}')).toBe(false);
  });

  it("stays hidden when the file exists but cannot be read", () => {
    expect(readStoredHidden(failing("EACCES"))).toBe(true);
  });

  it("stays hidden when the file is damaged", () => {
    expect(readStoredHidden(() => '{"hidden":tr')).toBe(true);
    expect(readStoredHidden(() => "")).toBe(true);
    expect(readStoredHidden(() => "null")).toBe(true);
  });
});
