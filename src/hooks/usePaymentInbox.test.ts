import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePaymentInbox } from "./usePaymentInbox";

const native = vi.hoisted(() => ({
  platform: "ios",
  list: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("@capacitor/core", () => ({
  Capacitor: { getPlatform: () => native.platform },
  registerPlugin: () => ({ list: native.list, remove: native.remove }),
}));
vi.mock("@capacitor/app", () => ({
  App: { addListener: async () => ({ remove: vi.fn() }) },
}));

const item = { id: "1", amount: "3", payee: "A", card: "", date: "2026-01-01" };

describe("usePaymentInbox", () => {
  beforeEach(() => {
    native.platform = "ios";
    native.list.mockReset().mockResolvedValue({ payments: [item] });
    native.remove.mockReset().mockResolvedValue(undefined);
  });

  it("lists what is waiting and drops what is dealt with", async () => {
    const { result } = renderHook(() => usePaymentInbox());
    await waitFor(() => expect(result.current.payments).toEqual([item]));
    await act(() => result.current.remove("1"));
    expect(native.remove).toHaveBeenCalledWith({ id: "1" });
    expect(result.current.payments).toEqual([]);
  });

  it("removes both notes of a payment that was noted twice", async () => {
    const note = { ...item, card: "Visa", date: "2026-01-01T10:00:00Z" };
    native.list.mockResolvedValue({ payments: [note, { ...note, id: "2" }] });
    const { result } = renderHook(() => usePaymentInbox());
    await waitFor(() => expect(result.current.payments).toHaveLength(1));
    await act(() => result.current.remove("1"));
    expect(native.remove.mock.calls).toEqual([[{ id: "1" }], [{ id: "2" }]]);
    expect(result.current.payments).toEqual([]);
  });

  it("removes only one of two real payments once they are split", async () => {
    localStorage.clear();
    const note = { ...item, card: "Visa", date: "2026-01-01T10:00:00Z" };
    native.list.mockResolvedValue({ payments: [note, { ...note, id: "2" }] });
    const { result } = renderHook(() => usePaymentInbox());
    await waitFor(() => expect(result.current.payments).toHaveLength(1));
    await act(() => result.current.split(result.current.payments[0]));
    expect(result.current.payments.map((p) => p.id)).toEqual(["1", "2"]);
    await act(() => result.current.remove("1"));
    expect(native.remove.mock.calls).toEqual([[{ id: "1" }]]);
    expect(result.current.payments.map((p) => p.id)).toEqual(["2"]);
    localStorage.clear();
  });

  it("lists quick notes on Android too", async () => {
    native.platform = "android";
    const { result } = renderHook(() => usePaymentInbox());
    await waitFor(() => expect(result.current.payments).toEqual([item]));
  });

  it("does nothing away from the phone apps", () => {
    native.platform = "web";
    const { result } = renderHook(() => usePaymentInbox());
    expect(native.list).not.toHaveBeenCalled();
    expect(result.current.payments).toEqual([]);
  });
});
