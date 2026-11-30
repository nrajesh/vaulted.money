import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useIgnoreDoubleClickClose } from "./useIgnoreDoubleClickClose";

const press = (handler: (event: Event) => void) => {
  const event = new Event("pointerdown", { cancelable: true });
  handler(event);
  return event.defaultPrevented;
};

describe("useIgnoreDoubleClickClose", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps the window open for the second press of a double click", () => {
    const { result } = renderHook(() => useIgnoreDoubleClickClose(true));
    vi.advanceTimersByTime(200);
    expect(press(result.current)).toBe(true);
  });

  it("lets a later press outside close the window", () => {
    const { result } = renderHook(() => useIgnoreDoubleClickClose(true));
    vi.advanceTimersByTime(600);
    expect(press(result.current)).toBe(false);
  });

  it("starts over each time the window opens", () => {
    const { result, rerender } = renderHook(
      (open: boolean) => useIgnoreDoubleClickClose(open),
      { initialProps: false },
    );
    vi.advanceTimersByTime(5000);
    rerender(true);
    expect(press(result.current)).toBe(true);
  });
});
