import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useKeyboardHeight } from "./useKeyboardHeight";

describe("useKeyboardHeight", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("follows a keyboard that covers the page", () => {
    const viewport = Object.assign(new EventTarget(), {
      height: window.innerHeight,
      offsetTop: 0,
      scale: 1,
    });
    vi.stubGlobal("visualViewport", viewport);
    const { result } = renderHook(() => useKeyboardHeight());
    expect(result.current).toBe(0);

    viewport.height -= 300;
    act(() => void viewport.dispatchEvent(new Event("resize")));
    expect(result.current).toBe(300);

    // The phone moved the page up to show the field.
    viewport.offsetTop = 100;
    act(() => void viewport.dispatchEvent(new Event("scroll")));
    expect(result.current).toBe(200);
  });

  it("is 0 while the page is zoomed in, or without the browser's support", () => {
    vi.stubGlobal("visualViewport", {
      ...new EventTarget(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      height: 200,
      offsetTop: 0,
      scale: 2,
    });
    expect(renderHook(() => useKeyboardHeight()).result.current).toBe(0);
    vi.stubGlobal("visualViewport", undefined);
    expect(renderHook(() => useKeyboardHeight()).result.current).toBe(0);
  });
});
