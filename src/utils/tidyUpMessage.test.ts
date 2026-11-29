import { describe, expect, it } from "vitest";
import i18n from "i18next";
import type { TidyUpResult } from "@/types/dataProvider";
import { tidyUpMessage } from "./tidyUpMessage";

const result = (over: Partial<TidyUpResult>): TidyUpResult => ({
  vendors: [],
  categories: [],
  sub_categories: [],
  schedules_ended: 0,
  budgets_removed: 0,
  ...over,
});

describe("tidyUpMessage", () => {
  it("counts removed items, budgets and ended schedules across ledgers", async () => {
    const t = (await i18n.createInstance().init({ lng: "en" })) ?? i18n.t;

    expect(
      tidyUpMessage(t, [
        result({ vendors: ["A"], categories: ["B"], budgets_removed: 1 }),
        result({
          sub_categories: ["C"],
          budgets_removed: 2,
          schedules_ended: 4,
        }),
      ]),
    ).toBe("Removed: 3 unused items, 3 budgets. Schedules ended: 4.");
  });
});
