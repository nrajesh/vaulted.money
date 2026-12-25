import i18n from "i18next";
/**
 * Category and sub-category are picked in one "Category:Sub-category" field.
 * They are still stored as two names, so a choice travels as an unambiguous
 * key and is only joined for display.
 */
export interface CategoryPath {
  category: string;
  subCategory: string;
}

export const categoryPathKey = (category: string, subCategory: string) =>
  category ? JSON.stringify([category, subCategory]) : "";

export const parseCategoryKey = (key: string): CategoryPath => {
  if (!key) return { category: "", subCategory: "" };
  const [category, subCategory] = JSON.parse(key) as [string, string];
  return { category, subCategory };
};

// Names saved before ":" was ruled out get another separator, so the reader
// can still tell where the category ends.
export const categoryPathLabel = (category: string, subCategory: string) => {
  if (!subCategory) return category;
  const separator = `${category}${subCategory}`.includes(":") ? " › " : ":";
  return `${category}${separator}${subCategory}`;
};

export const categoryPathOptions = (
  categories: { id: string; name: string }[],
  subCategories: { category_id: string; name: string }[],
  transactions: { category?: string; sub_category?: string | null }[],
  current: CategoryPath,
) => {
  const tree = new Map<string, Set<string>>();
  const add = (category: string, subCategory?: string | null) => {
    if (!category || category === "Transfer") return;
    const subs = tree.get(category) ?? new Set<string>();
    if (subCategory) subs.add(subCategory);
    tree.set(category, subs);
  };
  const nameById = new Map(categories.map((c) => [c.id, c.name]));
  categories.forEach((c) => add(c.name));
  subCategories.forEach((s) => add(nameById.get(s.category_id) ?? "", s.name));
  // Sub-categories that exist only on entries, for categories still defined.
  transactions.forEach((t) => {
    if (t.category && tree.has(t.category)) add(t.category, t.sub_category);
  });
  add(current.category, current.subCategory);

  return [...tree.keys()]
    .sort((a, b) => a.localeCompare(b))
    .flatMap((category) =>
      ["", ...[...tree.get(category)!].sort((a, b) => a.localeCompare(b))].map(
        (subCategory) => ({
          value: categoryPathKey(category, subCategory),
          label: categoryPathLabel(category, subCategory),
        }),
      ),
    );
};

export const splitTypedCategory = (
  text: string,
  categories: { name: string }[],
): CategoryPath => {
  const existing = (name: string) =>
    categories.find((c) => c.name.toLowerCase() === name.toLowerCase())?.name;
  const whole = existing(text.trim());
  if (whole) return { category: whole, subCategory: "" };

  const [first, ...rest] = text.split(":");
  const category = first.trim();
  return {
    category: existing(category) ?? category,
    // New names never contain ":".
    subCategory: rest
      .map((part) => part.trim())
      .join(" ")
      .trim(),
  };
};

/** ":" separates category from sub-category, so names cannot contain it. */
export const assertCategoryName = (name: string) => {
  if (name.includes(":")) {
    throw new Error(
      i18n.t("categoryName.noColon", {
        defaultValue: "Names cannot contain a colon (:).",
      }),
    );
  }
};
