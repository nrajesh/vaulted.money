import { describe, expect, it } from "vitest";
import { parseSearchQuery } from "@/utils/searchParser";

const context = {
  accounts: [{ name: "Checking", slug: "checking" }],
  categories: [{ name: "Groceries", slug: "groceries" }],
  subCategories: [],
  vendors: [{ name: "Hoy Bakery", slug: "hoy-bakery" }],
};
const read = (query: string) =>
  parseSearchQuery(query, context, { now: new Date(2026, 5, 17, 12) });

describe("search phrases in the other app languages", () => {
  it.each([
    ["gastos el mes pasado", "expenses last month"],
    ["ingresos este año", "income this year"],
    ["Groceries más de 100", "Groceries over 100"],
    ["últimos 7 días", "last 7 days"],
    ["entre enero y marzo", "between january and march"],
    ["uitgaven vorige maand", "expenses last month"],
    ["inkomsten dit jaar", "income this year"],
    ["minder dan 50 gisteren", "under 50 yesterday"],
    ["afgelopen 30 dagen", "last 30 days"],
    ["sinds maart", "since march"],
    ["上个月支出", "expenses last month"],
    ["今年收入", "income this year"],
    ["超过100", "over 100"],
    ["最近7天", "last 7 days"],
    ["3月", "march"],
    ["கடந்த மாதம் செலவுகள்", "expenses last month"],
    ["இந்த ஆண்டு வருமானம்", "income this year"],
    ["100 க்கு மேல்", "over 100"],
    ["நேற்று", "yesterday"],
  ])("reads %s as %s", (other, english) => {
    expect(read(other)).toEqual(read(english));
  });

  it("leaves a word that is part of a name alone", () => {
    expect(read("Hoy Bakery").selectedVendors).toEqual(["hoy-bakery"]);
    expect(read("Hoy Bakery").dateRange).toBeUndefined();
  });
});
