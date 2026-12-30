import { afterEach, describe, expect, it, vi } from "vitest";
import { onReturnToApp } from "./returnToApp";

const show = (state: DocumentVisibilityState) => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  document.dispatchEvent(new Event("visibilitychange"));
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("onReturnToApp", () => {
  it("notices a click into a desktop window that never counted as hidden", () => {
    const onReturn = vi.fn();
    const stop = onReturnToApp(onReturn);
    window.dispatchEvent(new Event("focus"));
    expect(onReturn).toHaveBeenCalledTimes(1);
    stop();
  });

  it("counts one return once, and reports leaving apart", () => {
    const onReturn = vi.fn();
    const onLeave = vi.fn();
    const stop = onReturnToApp(onReturn, onLeave);
    show("hidden");
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onReturn).not.toHaveBeenCalled();
    show("visible");
    window.dispatchEvent(new Event("focus"));
    expect(onReturn).toHaveBeenCalledTimes(1);
    stop();
  });

  it("stops listening", () => {
    const onReturn = vi.fn();
    onReturnToApp(onReturn)();
    window.dispatchEvent(new Event("focus"));
    show("visible");
    expect(onReturn).not.toHaveBeenCalled();
  });
});
