import { describe, expect, it } from "vitest";
import { formatMonthYear } from "./dateFormat";

describe("whole-month labels", () => {
  it("are written in the app language", () => {
    const november = new Date(2026, 10, 15);
    expect(formatMonthYear(november, "en")).toBe("November 2026");
    expect(formatMonthYear(november, "es")).toMatch(/noviembre/);
    expect(formatMonthYear(november, "nl")).toMatch(/november/);
  });
});
