import { describe, expect, it } from "vitest";
import {
  groupSmallSlices,
  MAX_NAMED_SLICES,
  OTHER_COLOR,
  PIE_COLORS,
  sliceColor,
} from "@/utils/pieSlices";

const items = (amounts: number[]) =>
  amounts.map((amount, index) => ({ name: `Item ${index + 1}`, amount }));

describe("groupSmallSlices", () => {
  it("leaves a short list alone", () => {
    const { slices, others } = groupSmallSlices(items([50, 30, 20]), "Other");
    expect(slices.map((s) => s.name)).toEqual(["Item 1", "Item 2", "Item 3"]);
    expect(others).toEqual([]);
  });

  it("keeps the biggest few and adds the rest into one Other slice", () => {
    // 40 equal categories: each is 2.5%, so the limit of 8 is what applies.
    const list = items(Array.from({ length: 40 }, () => 10));
    const { slices, others } = groupSmallSlices(list, "Other");
    expect(slices).toHaveLength(MAX_NAMED_SLICES + 1);
    expect(slices[slices.length - 1]).toMatchObject({
      name: "Other",
      isOther: true,
      amount: 320,
    });
    expect(others).toHaveLength(32);
  });

  it("folds slices under 2 percent into Other even when there are few", () => {
    const { slices, others } = groupSmallSlices(
      items([900, 60, 15, 15, 10]),
      "Other",
    );
    // 15, 15 and 10 are each 1.5% or less of 1000.
    expect(slices.map((s) => s.name)).toEqual(["Item 1", "Item 2", "Other"]);
    expect(others.map((o) => o.amount)).toEqual([15, 15, 10]);
  });

  it("never changes the total", () => {
    const list = items([500, 200, 90, 60, 40, 30, 20, 10, 8, 5, 3, 2, 1, 1]);
    const total = list.reduce((sum, i) => sum + i.amount, 0);
    const { slices } = groupSmallSlices(list, "Other");
    expect(slices.reduce((sum, s) => sum + s.amount, 0)).toBe(total);
  });

  it("does not make an Other out of a single leftover", () => {
    const { slices, others } = groupSmallSlices(
      items([100, 100, 100, 100, 100, 100, 100, 100, 100]),
      "Other",
    );
    expect(slices).toHaveLength(9);
    expect(slices.some((s) => s.isOther)).toBe(false);
    expect(others).toEqual([]);
  });

  it("copes with an empty list and with zero amounts", () => {
    expect(groupSmallSlices([], "Other")).toEqual({ slices: [], others: [] });
    expect(groupSmallSlices(items([0, 0]), "Other").slices).toHaveLength(2);
  });
});

describe("sliceColor", () => {
  it("gives every visible slice its own colour", () => {
    const list = items(Array.from({ length: 60 }, (_, i) => 100 - i));
    const { slices } = groupSmallSlices(list, "Other");
    const colours = slices.map((s, i) => sliceColor(i, s.isOther));
    expect(new Set(colours).size).toBe(colours.length);
    expect(colours[colours.length - 1]).toBe(OTHER_COLOR);
  });

  it("has a colour for the largest possible set of named slices", () => {
    expect(PIE_COLORS.length).toBeGreaterThanOrEqual(MAX_NAMED_SLICES + 1);
  });
});
