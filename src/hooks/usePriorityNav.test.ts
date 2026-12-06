import { describe, expect, it } from "vitest";
import { countFittingItems } from "./usePriorityNav";

describe("homepage menu items that fit", () => {
  const itemWidths = [100, 100, 100, 100];

  it("shows every item, and no menu button, when they all fit", () => {
    // 4 items and 3 gaps of 4px = 412px
    expect(
      countFittingItems({
        itemWidths,
        gap: 4,
        available: 412,
        menuButtonWidth: 44,
      }),
    ).toBe(4);
  });

  it("keeps room for the menu button once anything moves into it", () => {
    // 411px is one short; with the button there is room for three (308px)
    expect(
      countFittingItems({
        itemWidths,
        gap: 4,
        available: 411,
        menuButtonWidth: 44,
      }),
    ).toBe(3);
    expect(
      countFittingItems({
        itemWidths,
        gap: 4,
        available: 351,
        menuButtonWidth: 44,
      }),
    ).toBe(2);
  });

  it("can move every item into the menu", () => {
    expect(
      countFittingItems({
        itemWidths,
        gap: 4,
        available: 120,
        menuButtonWidth: 44,
      }),
    ).toBe(0);
  });

  it("treats unmeasured items as fitting", () => {
    expect(
      countFittingItems({
        itemWidths: [0, 0, 0],
        gap: 4,
        available: 0,
        menuButtonWidth: 44,
      }),
    ).toBe(3);
  });
});
