import type { TFunction } from "i18next";
import type { TidyUpResult } from "@/types/dataProvider";

/**
 * What a tidy-up did, summed over the ledgers: one short sentence per kind of
 * thing it removed. Nothing removed, nothing to say: a row of zeros after an
 * import read as if the import itself had failed.
 */
export const tidyUpMessage = (
  t: TFunction,
  results: TidyUpResult[],
): string => {
  const sum = (count: (result: TidyUpResult) => number) =>
    results.reduce((total, result) => total + count(result), 0);
  const items = sum(
    (r) => r.vendors.length + r.categories.length + r.sub_categories.length,
  );
  const budgets = sum((r) => r.budgets_removed);
  const schedules = sum((r) => r.schedules_ended);
  return [
    items > 0 &&
      t("importOptions.tidiedItems", {
        items,
        defaultValue: "Unused payees and categories removed: {{items}}.",
      }),
    budgets > 0 &&
      t("importOptions.tidiedBudgets", {
        budgets,
        defaultValue: "Budgets removed: {{budgets}}.",
      }),
    schedules > 0 &&
      t("importOptions.tidiedSchedules", {
        schedules,
        defaultValue: "Schedules ended: {{schedules}}.",
      }),
  ]
    .filter(Boolean)
    .join(" ");
};
