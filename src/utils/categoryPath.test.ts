import { describe, expect, it } from "vitest";
import {
  assertCategoryName,
  categoryPathKey,
  categoryPathOptions,
  parseCategoryKey,
  splitTypedCategory,
} from "./categoryPath";

const categories = [
  { id: "f", name: "Food" },
  { id: "t", name: "Travel" },
  { id: "x", name: "Transfer" },
  { id: "h", name: "Health: Care" },
];
const subCategories = [
  { category_id: "f", name: "Groceries" },
  { category_id: "h", name: "Dentist" },
];
const labels = (current = { category: "", subCategory: "" }) =>
  categoryPathOptions(
    categories,
    subCategories,
    [{ category: "Travel", sub_category: "Fuel" }],
    current,
  ).map((option) => option.label);

describe("category path", () => {
  it("lists each category alone and with each of its sub-categories", () => {
    expect(labels()).toEqual([
      "Food",
      "Food:Groceries",
      "Health: Care",
      "Health: Care › Dentist",
      "Travel",
      "Travel:Fuel",
    ]);
  });

  it("includes the current choice even when it is new", () => {
    expect(labels({ category: "Pets", subCategory: "Vet" })).toContain(
      "Pets:Vet",
    );
  });

  it("gets both names back from an option", () => {
    expect(
      parseCategoryKey(categoryPathKey("Health: Care", "Dentist")),
    ).toEqual({ category: "Health: Care", subCategory: "Dentist" });
    expect(parseCategoryKey("")).toEqual({ category: "", subCategory: "" });
    expect(categoryPathKey("", "")).toBe("");
  });

  it("splits typed text on the first colon, reusing existing spellings", () => {
    const split = (text: string) => splitTypedCategory(text, categories);
    expect(split(" food : Snacks ")).toEqual({
      category: "Food",
      subCategory: "Snacks",
    });
    expect(split("Pets")).toEqual({ category: "Pets", subCategory: "" });
    expect(split("Pets:Vet:Jabs")).toEqual({
      category: "Pets",
      subCategory: "Vet Jabs",
    });
    expect(split("health: care")).toEqual({
      category: "Health: Care",
      subCategory: "",
    });
  });
});

describe("assertCategoryName", () => {
  it("refuses a colon and accepts everything else", () => {
    expect(() => assertCategoryName("Food:Out")).toThrow(/colon/);
    expect(() => assertCategoryName("Food & drink")).not.toThrow();
  });
});
