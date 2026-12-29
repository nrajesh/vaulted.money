import { describe, expect, it } from "vitest";
import { newestFirst, oldestFirst } from "./transactionOrder";

const row = (id: string, date: string, created_at: string) => ({
  id,
  date,
  created_at,
});

describe("transaction order", () => {
  const breakfast = row("z", "2026-12-28T12:00:00", "2026-12-28T08:00:00.000Z");
  const lunch = row("a", "2026-12-28T12:00:00", "2026-12-28T13:00:00.000Z");
  const dayBefore = row("m", "2026-12-27T12:00:00", "2026-12-28T20:00:00.000Z");

  it("puts the entry saved last on top of its day", () => {
    expect([dayBefore, breakfast, lunch].sort(newestFirst)).toEqual([
      lunch,
      breakfast,
      dayBefore,
    ]);
  });

  it("is the exact reverse of oldest first", () => {
    const rows = [lunch, dayBefore, breakfast, { ...lunch, id: "b" }];
    expect([...rows].sort(newestFirst)).toEqual(
      [...rows].sort(oldestFirst).reverse(),
    );
  });

  it("does not fail on a row without a saved time", () => {
    const old = { id: "x", date: "2026-12-28T12:00:00" };
    expect([old, lunch].sort(newestFirst)[0]).toBe(lunch);
  });
});
