import { describe, expect, it } from "vitest";
import i18n from "i18next";
import { repeatLabel } from "./repeatLabel";
import { scheduledScreens } from "@/i18n/areas/scheduledScreens";

type Language = "en" | "es" | "zh" | "nl" | "ta";

async function translator(lng: Language) {
  const instance = i18n.createInstance();
  await instance.init({
    lng,
    resources: Object.fromEntries(
      Object.entries(scheduledScreens).map(([code, tree]) => [
        code,
        { translation: tree },
      ]),
    ),
  });
  return instance.t;
}

describe("repeatLabel", () => {
  it("shows a short code as words, not as '2w'", async () => {
    const t = await translator("en");
    expect(repeatLabel("2w", t)).toBe("Every 2 weeks");
    expect(repeatLabel("1w", t)).toBe("Every week");
    expect(repeatLabel("1m", t)).toBe("Every month");
    expect(repeatLabel("10d", t)).toBe("Every 10 days");
    expect(repeatLabel("3y", t)).toBe("Every 3 years");
  });

  it("words the named repeats the same way", async () => {
    const t = await translator("en");
    expect(repeatLabel("Weekly", t)).toBe("Every week");
    expect(repeatLabel("Monthly", t)).toBe("Every month");
    expect(repeatLabel("One-time", t)).toBe("Once");
  });

  it("leaves anything it does not know as stored", async () => {
    const t = await translator("en");
    expect(repeatLabel("Fortnightly", t)).toBe("Fortnightly");
    expect(repeatLabel("2x", t)).toBe("2x");
  });

  it("speaks every app language", async () => {
    expect(repeatLabel("2w", await translator("es"))).toBe("Cada 2 semanas");
    expect(repeatLabel("2w", await translator("zh"))).toBe("每 2 周");
    expect(repeatLabel("1w", await translator("zh"))).toBe("每 1 周");
    expect(repeatLabel("2w", await translator("nl"))).toBe("Elke 2 weken");
    expect(repeatLabel("1y", await translator("nl"))).toBe("Elk jaar");
    expect(repeatLabel("2w", await translator("ta"))).toContain("2");
  });
});
