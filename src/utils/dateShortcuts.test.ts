import { describe, expect, it } from "vitest";
import { dateShortcuts } from "./dateShortcuts";

const dates = (now: Date) =>
  dateShortcuts(now).map((s) => `${s.kind} ${s.date}`);

describe("one-tap dates", () => {
  it("offers last Friday to next Monday, in order", () => {
    // A Wednesday.
    expect(dates(new Date(2026, 10, 11, 23, 30))).toEqual([
      "lastFriday 2026-11-06",
      "yesterday 2026-11-10",
      "today 2026-11-11",
      "tomorrow 2026-11-12",
      "nextMonday 2026-11-16",
    ]);
  });

  it("does not offer the same day twice", () => {
    // A Saturday: last Friday is yesterday.
    expect(dates(new Date(2026, 10, 7))[0]).toBe("yesterday 2026-11-06");
    // A Sunday: next Monday is tomorrow.
    expect(dates(new Date(2026, 10, 8)).at(-1)).toBe("tomorrow 2026-11-09");
  });
});
