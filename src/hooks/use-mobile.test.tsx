import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useIsMobile } from "@/hooks/use-mobile";

type Listener = (event: { matches: boolean }) => void;

/** A matchMedia whose answer and width the test controls separately. */
function mockMedia(matches: boolean) {
  const listeners = new Set<Listener>();
  window.matchMedia = vi.fn(() => ({
    matches,
    addEventListener: (_: string, fn: Listener) => listeners.add(fn),
    removeEventListener: (_: string, fn: Listener) => listeners.delete(fn),
  })) as unknown as typeof window.matchMedia;
  return (next: boolean) => listeners.forEach((fn) => fn({ matches: next }));
}

describe("useIsMobile", () => {
  const original = window.matchMedia;
  afterEach(() => {
    window.matchMedia = original;
  });

  it("follows the CSS media query even when window.innerWidth disagrees", () => {
    // The page is phone-sized for the CSS, but the width still reads wide.
    Object.defineProperty(window, "innerWidth", {
      value: 991,
      configurable: true,
    });
    mockMedia(true);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
  });

  it("uses the answer in the change event, not the width at that moment", () => {
    Object.defineProperty(window, "innerWidth", {
      value: 1200,
      configurable: true,
    });
    const fire = mockMedia(false);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);

    act(() => fire(true));
    expect(result.current).toBe(true);
    act(() => fire(false));
    expect(result.current).toBe(false);
  });

  it("falls back to the width where there is no matchMedia", () => {
    // @ts-expect-error -- simulate an environment without matchMedia
    window.matchMedia = undefined;
    Object.defineProperty(window, "innerWidth", {
      value: 400,
      configurable: true,
    });
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
  });
});
