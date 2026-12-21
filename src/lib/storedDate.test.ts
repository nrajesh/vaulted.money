import { afterEach, describe, expect, it } from "vitest";
import { formatDateToYYYYMMDD, parseStoredDate, toStoredDate } from "./utils";

/*
 * A transaction date is a calendar day. Saved as midnight UTC it showed up a
 * day early for anyone west of UTC (the "I have to enter tomorrow" bug).
 */

const originalTimeZone = process.env.TZ;
afterEach(() => {
  if (originalTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimeZone;
});

describe("toStoredDate", () => {
  it.each([
    "America/Denver", // UTC-7 in winter, the reported case
    "America/Los_Angeles",
    "Pacific/Honolulu", // UTC-10
    "UTC",
    "Europe/Paris",
    "Asia/Kolkata", // UTC+5:30
    "Pacific/Auckland", // UTC+13 in summer
  ])("shows the day that was picked back in %s", (timeZone) => {
    process.env.TZ = timeZone;
    const stored = toStoredDate("2026-12-21");
    expect(formatDateToYYYYMMDD(stored)).toBe("2026-12-21");
  });

  it("keeps the day when the clock is moved up to 12 hours afterwards", () => {
    process.env.TZ = "Europe/Paris";
    const stored = toStoredDate("2026-12-21");
    process.env.TZ = "America/Denver"; // 8 hours behind Paris in winter
    expect(formatDateToYYYYMMDD(stored)).toBe("2026-12-21");
  });

  it("stores local noon, not midnight UTC", () => {
    process.env.TZ = "America/Denver";
    expect(toStoredDate("2026-12-21")).toBe("2026-12-21T19:00:00.000Z");
  });

  it("leaves a full timestamp on its own instant", () => {
    process.env.TZ = "America/Denver";
    expect(toStoredDate("2026-12-21T03:30:00.000Z")).toBe(
      "2026-12-21T03:30:00.000Z",
    );
  });
});

describe("plain dates are read as that day", () => {
  it.each(["America/Denver", "Europe/Paris", "Pacific/Auckland"])(
    "in %s",
    (timeZone) => {
      process.env.TZ = timeZone;
      expect(formatDateToYYYYMMDD("2026-12-21")).toBe("2026-12-21");
      const parsed = parseStoredDate("2026-12-21");
      expect(formatDateToYYYYMMDD(parsed)).toBe("2026-12-21");
      expect(parsed.getHours()).toBe(12);
    },
  );

  it("reads a timestamp as a timestamp", () => {
    process.env.TZ = "America/Denver";
    expect(parseStoredDate("2026-12-21T19:00:00.000Z").toISOString()).toBe(
      "2026-12-21T19:00:00.000Z",
    );
  });
});
