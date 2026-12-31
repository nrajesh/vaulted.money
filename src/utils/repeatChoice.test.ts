import i18n from "i18next";
import { describe, expect, it } from "vitest";
import { repeatChoicesWords } from "@/i18n/areas/repeatChoices";
import { scheduledScreens } from "@/i18n/areas/scheduledScreens";
import { readRepeat, repeatRuleOf } from "./repeatChoice";
import { repeatText } from "./repeatLabel";

describe("the repeat of the schedule window", () => {
  const plain = { value: "1", unit: "m", on: "", weekend: "" } as const;

  it("keeps the day only when the date alone would lose it", () => {
    expect(repeatRuleOf(plain, "2027-01-15")).toEqual({
      frequency: "1m",
      repeat_on: null,
      weekend_rule: null,
    });
    expect(repeatRuleOf(plain, "2027-01-31").repeat_on).toBe("31");
    expect(
      repeatRuleOf({ ...plain, weekend: "before" }, "2027-01-15"),
    ).toMatchObject({ repeat_on: "15", weekend_rule: "before" });
  });

  it("drops the day for weeks, and the weekend rule for a named day", () => {
    const named = { ...plain, on: "last-friday", weekend: "after" } as const;
    expect(repeatRuleOf(named, "2027-01-29")).toMatchObject({
      repeat_on: "last-friday",
      weekend_rule: null,
    });
    expect(repeatRuleOf({ ...named, unit: "w" }, "2027-01-29")).toEqual({
      frequency: "1w",
      repeat_on: null,
      weekend_rule: null,
    });
  });

  it("still aims for the 31st when a saved one stands on 28 February", () => {
    const choice = readRepeat({
      frequency: "1m",
      date: "2027-02-28T12:00:00",
      repeat_on: "31",
    });
    expect(repeatRuleOf(choice, "2027-02-28").repeat_on).toBe("31");
    // A newly picked date brings its own day.
    expect(repeatRuleOf(choice, "2027-03-12").repeat_on).toBeNull();
  });
});

describe("the repeat in words", () => {
  const say = async (language: "en" | "nl", rule: object) => {
    const instance = i18n.createInstance();
    await instance.init({
      lng: language,
      resources: {
        [language]: {
          translation: {
            scheduled: {
              ...(scheduledScreens[language] as { scheduled: object })
                .scheduled,
              ...(repeatChoicesWords[language] as { scheduled: object })
                .scheduled,
            },
          },
        },
      },
    });
    return repeatText(
      { frequency: "1m", ...rule },
      instance.t,
      instance.language,
    );
  };

  it("names the day", async () => {
    expect(await say("en", {})).toBe("Every month");
    expect(await say("en", { repeat_on: "31" })).toBe("Every month, on day 31");
    expect(await say("en", { repeat_on: "last-weekday" })).toBe(
      "Every month, on the last weekday",
    );
    expect(await say("en", { repeat_on: "second-tuesday" })).toBe(
      "Every month, on the second Tuesday",
    );
    expect(await say("nl", { repeat_on: "first-monday" })).toMatch(
      /op de eerste maandag$/,
    );
  });
});
