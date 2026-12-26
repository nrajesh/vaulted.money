import { describe, expect, it } from "vitest";
import { compareAccounts, compareForPicking, movedOrder } from "./accountOrder";

const account = (
  id: string,
  over: { sort_order?: number; hidden?: boolean; type?: string } = {},
) => ({ id, name: id, type: "Checking", ...over });

describe("account order", () => {
  it("groups by type, then the chosen order, then the name", () => {
    const list = [
      account("b"),
      account("z", { sort_order: 0 }),
      account("a"),
      account("s", { type: "Savings" }),
    ];
    expect(list.sort(compareAccounts).map((a) => a.id)).toEqual([
      "z",
      "a",
      "b",
      "s",
    ]);
  });

  it("puts hidden accounts last in pickers", () => {
    const list = [account("a", { hidden: true }), account("b")];
    expect(list.sort(compareForPicking).map((a) => a.id)).toEqual(["b", "a"]);
  });

  it("moves past the next shown account, skipping hidden ones", () => {
    const list = [account("a"), account("h", { hidden: true }), account("c")];
    const shown = (a: { hidden?: boolean }) => !a.hidden;
    expect(movedOrder(list, "c", -1, shown)).toEqual(["c", "a", "h"]);
    expect(movedOrder(list, "a", -1, shown)).toBeNull();
  });
});
