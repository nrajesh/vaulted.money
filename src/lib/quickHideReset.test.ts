import { describe, expect, it, vi } from "vitest";
import { eraseThisBrowser } from "@/lib/quickHideReset";

describe("eraseThisBrowser", () => {
  it("deletes the books, then everything stored here, then reloads, in that order", async () => {
    const order: string[] = [];
    const dataProvider = {
      clearAllData: vi.fn(async (options?: unknown) => {
        order.push("books");
        expect(options).toBeUndefined();
      }),
    };
    const storage = { clear: vi.fn(() => void order.push("storage")) };
    const reload = vi.fn(() => void order.push("reload"));

    await eraseThisBrowser(dataProvider, storage, reload);

    // No safety copies are kept: one would hand the books to whoever pressed it.
    expect(order).toEqual(["books", "storage", "reload"]);
  });

  it("changes nothing else, and does not reload, when the books cannot be deleted", async () => {
    const dataProvider = {
      clearAllData: vi.fn(async () => {
        throw new Error("blocked");
      }),
    };
    const storage = { clear: vi.fn() };
    const reload = vi.fn();

    await expect(
      eraseThisBrowser(dataProvider, storage, reload),
    ).rejects.toThrow("blocked");
    expect(storage.clear).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });
});
