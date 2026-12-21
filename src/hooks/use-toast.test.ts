import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { toast, useToast } from "./use-toast";

describe("toast auto-dismiss", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("closes a toast after its duration without Radix's timer", () => {
    const { result } = renderHook(() => useToast());
    act(() => {
      toast({ title: "Deleted", duration: 3000 });
    });
    expect(result.current.toasts[0].open).toBe(true);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.toasts[0].open).toBe(false);
  });

  it("holds the timer while focus is inside the toast and resumes on blur", () => {
    const { result } = renderHook(() => useToast());
    act(() => {
      toast({ title: "Deleted", duration: 3000 });
    });
    const t = result.current.toasts[0];
    const host = document.createElement("div");
    act(() => {
      t.onFocus?.({} as never);
      vi.advanceTimersByTime(60000);
    });
    expect(result.current.toasts[0].open).toBe(true);
    act(() => {
      t.onBlur?.({ currentTarget: host, relatedTarget: null } as never);
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.toasts[0].open).toBe(false);
  });
});
