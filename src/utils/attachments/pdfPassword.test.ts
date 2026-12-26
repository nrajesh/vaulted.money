import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  LockedPdfError,
  forgetPdfPasswords,
  passwordFor,
  setPdfPasswordAsker,
} from "./pdfPassword";

vi.mock("./pdfjs", () => ({
  openPdf: vi.fn(async (_data: ArrayBuffer, password?: string) => {
    if (password !== "secret")
      throw { name: "PasswordException", code: password ? 2 : 1 };
    return { loadingTask: { destroy: async () => undefined } };
  }),
  pdfPasswordProblem: (e: { code: number }) =>
    e.code === 2 ? "wrong" : "needed",
}));

const pdf = () => new File(["%PDF-"], "bill.pdf", { type: "application/pdf" });

describe("passwordFor", () => {
  beforeEach(() => forgetPdfPasswords());

  it("never asks about a photo", async () => {
    const asker = vi.fn();
    setPdfPasswordAsker(asker);
    const photo = new File(["x"], "bill.jpg", { type: "image/jpeg" });
    expect(await passwordFor(photo)).toBeUndefined();
    expect(asker).not.toHaveBeenCalled();
  });

  it("asks again after a wrong password, then reuses the right one", async () => {
    const asker = vi
      .fn()
      .mockResolvedValueOnce("nope")
      .mockResolvedValueOnce("secret");
    setPdfPasswordAsker(asker);
    expect(await passwordFor(pdf())).toBe("secret");
    expect(asker.mock.calls.map((c) => c[0].wrong)).toEqual([false, true]);
    expect(await passwordFor(pdf())).toBe("secret");
    expect(asker).toHaveBeenCalledTimes(2);
  });

  it("gives up when the person cancels", async () => {
    setPdfPasswordAsker(async () => null);
    await expect(passwordFor(pdf())).rejects.toBeInstanceOf(LockedPdfError);
  });
});
