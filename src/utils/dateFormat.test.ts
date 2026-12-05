import { describe, expect, it } from "vitest";
import { formatCompactPeriod, formatDisplayDate } from "./dateFormat";

describe("formatDisplayDate", () => {
  const date = new Date(2026, 9, 28, 12);

  it("names the month in the app language", () => {
    expect(formatDisplayDate(date, "en")).toBe("Oct 28, 2026");
    expect(formatDisplayDate(date, "es")).toMatch(/28.*oct.*2026/i);
    expect(formatDisplayDate(date, "nl")).toMatch(/28.*okt.*2026/i);
  });

  it("accepts ISO strings and survives bad input", () => {
    expect(formatDisplayDate(date.toISOString(), "en")).toBe("Oct 28, 2026");
    expect(formatDisplayDate("not a date", "en")).toBe("");
  });

  it("falls back for a custom language code the browser does not know", () => {
    expect(formatDisplayDate(date, "zz-invalid-code-!!")).toMatch(/2026/);
  });
});

describe("formatCompactPeriod", () => {
  it("names the year at both ends of a multi-year range", () => {
    expect(
      formatCompactPeriod(new Date(2021, 11, 6), new Date(2026, 11, 6), "en"),
    ).toBe("Dec 2021 – Dec 2026");
  });

  it("names the year once when the range stays inside it", () => {
    expect(
      formatCompactPeriod(new Date(2026, 0, 1), new Date(2026, 11, 31), "en"),
    ).toBe("Jan – Dec 2026");
  });

  it("shows a single month with its year", () => {
    expect(
      formatCompactPeriod(new Date(2026, 11, 1), new Date(2026, 11, 31), "en"),
    ).toBe("Dec 2026");
  });

  it("returns nothing for a backwards or invalid range", () => {
    expect(
      formatCompactPeriod(new Date(2026, 11, 1), new Date(2026, 0, 1), "en"),
    ).toBe("");
    expect(formatCompactPeriod(new Date("x"), new Date(), "en")).toBe("");
  });

  it("falls back for an unknown language code", () => {
    expect(
      formatCompactPeriod(new Date(2026, 0, 1), new Date(2026, 5, 1), "zz-!!"),
    ).toContain("2026");
  });
});
