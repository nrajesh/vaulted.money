import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  resetDisplayPreferencesCache,
  setDisplayPreferences,
  systemTextScale,
  useApplyDisplayPreferences,
} from "@/hooks/useDisplayPreferences";

/* Larger text up to 200%, and following the phone's own text size. */
describe("text size", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    resetDisplayPreferencesCache();
    document.documentElement.removeAttribute("data-text-size");
    document.documentElement.style.fontSize = "";
  });

  const phoneText = (px: string) => {
    vi.stubGlobal("CSS", { supports: () => true });
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      fontSize: px,
    } as CSSStyleDeclaration);
  };

  it("offers a step that reaches 200%", () => {
    renderHook(() => useApplyDisplayPreferences());
    setDisplayPreferences({ textSize: "largest" });
    renderHook(() => useApplyDisplayPreferences());
    expect(document.documentElement).toHaveAttribute(
      "data-text-size",
      "largest",
    );
  });

  it("follows the phone's text size, never smaller and at most double", () => {
    phoneText("23px");
    expect(systemTextScale()).toBeCloseTo(23 / 17);
    phoneText("14px");
    expect(systemTextScale()).toBe(1);
    phoneText("53px");
    expect(systemTextScale()).toBe(2);
  });

  it("uses the phone's size only while the app's own setting is Default", () => {
    phoneText("34px");
    renderHook(() => useApplyDisplayPreferences());
    expect(document.documentElement.style.fontSize).toBe("200%");
    expect(document.documentElement).toHaveAttribute("data-huge-text");
    setDisplayPreferences({ textSize: "large" });
    renderHook(() => useApplyDisplayPreferences());
    expect(document.documentElement.style.fontSize).toBe("");
  });
});
