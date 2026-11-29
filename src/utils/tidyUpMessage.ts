import type { TFunction } from "i18next";
import type { TidyUpResult } from "@/types/dataProvider";

/** The one line saying what a tidy-up did, summed over the ledgers. */
export const tidyUpMessage = (t: TFunction, results: TidyUpResult[]) => {
  const sum = (count: (result: TidyUpResult) => number) =>
    results.reduce((total, result) => total + count(result), 0);
  return t("importOptions.tidied", {
    items: sum(
      (r) => r.vendors.length + r.categories.length + r.sub_categories.length,
    ),
    budgets: sum((r) => r.budgets_removed),
    schedules: sum((r) => r.schedules_ended),
    defaultValue:
      "Removed: {{items}} unused items, {{budgets}} budgets. Schedules ended: {{schedules}}.",
  });
};
