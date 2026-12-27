import { toStoredDate } from "@/lib/utils";
import type {
  Budget,
  Category,
  IncomingTransaction,
  ScheduledTransaction,
  SubCategory,
  Transaction,
  Vendor,
} from "@/types/dataProvider";

/** Categories the app itself relies on; they are never removed. */
const KEPT_CATEGORIES = ["Others", "Transfer"];

/** Names are stored trimmed on entities, but imported rows may not be. */
const clean = (name: string | null | undefined) => (name ?? "").trim();
const pairKey = (category: string, subCategory: string) =>
  JSON.stringify([clean(category), clean(subCategory)]);

/**
 * The ledger as it will be once rows are imported, for a preview: the rows'
 * transactions, and the payees and categories that importing them creates.
 */
export function withIncoming(
  rows: LedgerRows,
  incoming: { replace: boolean; transactions: IncomingTransaction[] },
): LedgerRows {
  const added = incoming.transactions as Transaction[];
  const vendors = [...rows.vendors];
  const categories = [...rows.categories];
  const subCategories = [...rows.subCategories];
  const addVendor = (name: string, isAccount: boolean) => {
    if (!clean(name) || vendors.some((v) => clean(v.name) === clean(name))) {
      return;
    }
    vendors.push({ id: `new-${vendors.length}`, name, is_account: isAccount });
  };
  for (const t of added) addVendor(t.account, true);
  for (const t of added) {
    addVendor(t.vendor, false);
    if (!clean(t.category)) continue;
    let category = categories.find((c) => clean(c.name) === clean(t.category));
    if (!category) {
      category = { id: `new-${categories.length}`, name: t.category } as never;
      categories.push(category!);
    }
    const sub = clean(t.sub_category);
    const categoryId = category!.id;
    if (
      sub &&
      !subCategories.some(
        (s) => s.category_id === categoryId && clean(s.name) === sub,
      )
    ) {
      subCategories.push({
        id: `new-${subCategories.length}`,
        category_id: categoryId,
        name: sub,
      } as SubCategory);
    }
  }
  return {
    ...rows,
    transactions: [...(incoming.replace ? [] : rows.transactions), ...added],
    vendors,
    categories,
    subCategories,
  };
}

/** Noon of the day before the given date. */
const noonDayBefore = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1, 12);

/** One ledger's records; the caller scopes them. */
export interface LedgerRows {
  transactions: Transaction[];
  vendors: Vendor[];
  categories: Category[];
  subCategories: SubCategory[];
  scheduled: ScheduledTransaction[];
  budgets: Budget[];
}

/**
 * Decides what a tidy-up of one ledger does, without writing anything:
 * payees, categories and sub-categories with no transactions go, recurring
 * transactions that would bring one back are ended, and budgets that could no
 * longer match are deleted. Accounts are never removed.
 */
export function planTidyUp(rows: LedgerRows, now: Date) {
  const usedVendors = new Set(rows.transactions.map((t) => clean(t.vendor)));
  const usedCategories = new Set(
    rows.transactions.map((t) => clean(t.category)),
  );
  const usedPairs = new Set(
    rows.transactions.map((t) => pairKey(t.category, t.sub_category ?? "")),
  );
  const categoryName = new Map(rows.categories.map((c) => [c.id, c.name]));

  const vendors = rows.vendors.filter(
    (v) => !v.is_account && !usedVendors.has(clean(v.name)),
  );
  const categories = rows.categories.filter(
    (c) =>
      !KEPT_CATEGORIES.includes(c.name) && !usedCategories.has(clean(c.name)),
  );
  const removedCategoryIds = new Set(categories.map((c) => c.id));
  const subCategories = rows.subCategories.filter(
    (s) =>
      removedCategoryIds.has(s.category_id) ||
      !usedPairs.has(pairKey(categoryName.get(s.category_id) ?? "", s.name)),
  );

  const removedVendorIds = new Set(vendors.map((v) => v.id));
  const removedSubIds = new Set(subCategories.map((s) => s.id));
  const remainingVendors = rows.vendors.filter(
    (v) => !removedVendorIds.has(v.id),
  );
  const payees = new Set(remainingVendors.map((v) => clean(v.name)));
  const accounts = new Set(
    remainingVendors.filter((v) => v.is_account).map((v) => clean(v.name)),
  );
  const keptCategories = new Set([
    ...KEPT_CATEGORIES,
    ...rows.categories
      .filter((c) => !removedCategoryIds.has(c.id))
      .map((c) => clean(c.name)),
  ]);
  const remainingSubs = rows.subCategories.filter(
    (s) => !removedSubIds.has(s.id),
  );
  const keptPairs = new Set(
    remainingSubs.map((s) =>
      pairKey(categoryName.get(s.category_id) ?? "", s.name),
    ),
  );

  const endedSchedules = rows.scheduled.flatMap((s) => {
    const complete =
      accounts.has(clean(s.account)) &&
      payees.has(clean(s.vendor)) &&
      keptCategories.has(clean(s.category)) &&
      (!clean(s.sub_category) ||
        keptPairs.has(pairKey(s.category, s.sub_category!)));
    if (complete) return [];

    // Yesterday, or before the next due date when that is already past, so
    // that not even a missed occurrence is created.
    const next = new Date(s.date);
    const end = noonDayBefore(next < now ? next : now);
    if (s.end_date && new Date(s.end_date) <= end) return [];
    return [{ ...s, end_date: toStoredDate(end.toISOString()) }];
  });

  const removedVendorNames = new Set(vendors.map((v) => clean(v.name)));
  const removedSubNames = new Set(subCategories.map((s) => clean(s.name)));
  const keptSubNames = new Set(remainingSubs.map((s) => clean(s.name)));
  const removedCategoryNames = new Set(categories.map((c) => clean(c.name)));
  const budgets = rows.budgets.filter((b) => {
    const name = clean(b.budget_scope_name);
    if (removedCategoryIds.has(b.category_id)) return true;
    if (b.sub_category_id && removedSubIds.has(b.sub_category_id)) return true;
    if (b.budget_scope === "vendor") return removedVendorNames.has(name);
    if (b.budget_scope === "category") return removedCategoryNames.has(name);
    // A sub-category budget matches by name in any category.
    if (b.budget_scope === "sub_category") {
      return removedSubNames.has(name) && !keptSubNames.has(name);
    }
    return false;
  });

  return { vendors, categories, subCategories, endedSchedules, budgets };
}
