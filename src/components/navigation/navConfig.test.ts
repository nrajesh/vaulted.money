import { describe, expect, it } from "vitest";
import {
  BOTTOM_BAR_ITEM_IDS,
  NAV_GROUPS,
  findNavItem,
  isBottomBarPage,
  isNavItemActive,
  isNavItemVisible,
  showsAddButton,
  HEADER_MORE_ITEM_IDS,
} from "./navConfig";

const allItems = NAV_GROUPS.flatMap((group) =>
  group.items.flatMap((item) => [item, ...(item.children ?? [])]),
);

describe("navConfig", () => {
  it("groups pages by what people want to do", () => {
    expect(NAV_GROUPS.map((g) => g.id)).toEqual([
      "everyday",
      "plan",
      "organise",
      "ai",
      "more",
    ]);
    // Only three pages are left in it, so it is always shown, never folded.
    expect(NAV_GROUPS.find((g) => g.id === "more")?.collapsible).toBeFalsy();
  });

  it("offers Change history in More options", () => {
    const more = NAV_GROUPS.find((g) => g.id === "more")!.items;
    const ids = more.map((item) => item.id);
    expect(ids).toContain("changeHistory");
    expect(findNavItem("changeHistory")?.to).toBe("/change-history");
  });

  it("lists every page once", () => {
    const routes = allItems.flatMap((item) => (item.to ? [item.to] : []));
    expect(new Set(routes).size).toBe(routes.length);
    expect(routes).toEqual(
      expect.arrayContaining([
        "/dashboard",
        "/calendar",
        "/currencies",
        "/ai-providers",
        "/reports/essential",
        "/reports/advanced",
      ]),
    );
  });

  it("keeps the four everyday pages in the bottom bar", () => {
    expect(BOTTOM_BAR_ITEM_IDS.map((id) => findNavItem(id)?.to)).toEqual([
      "/dashboard",
      "/transactions",
      "/accounts",
      "/budgets",
    ]);
  });

  it("marks Reports active on both report pages", () => {
    const reports = findNavItem("reports")!;
    expect(isNavItemActive(reports, "/reports/essential")).toBe(true);
    expect(isNavItemActive(reports, "/reports/advanced")).toBe(true);
    expect(isNavItemActive(reports, "/budgets")).toBe(false);
  });

  it("knows when the current page lives behind More", () => {
    expect(isBottomBarPage("/accounts")).toBe(true);
    expect(isBottomBarPage("/calendar")).toBe(false);
    expect(isBottomBarPage("/reports/advanced")).toBe(false);
  });

  it("hides desktop-only and store-restricted items", () => {
    const ai = findNavItem("aiAssistant")!;
    const donate = findNavItem("donate")!;
    const phone = { isNative: true, hasDesktopBridge: false };
    const desktop = { isNative: false, hasDesktopBridge: true };
    // One AI entry for everyone; it also marks the old agent address.
    expect(isNavItemVisible(ai, phone)).toBe(true);
    expect(isNavItemActive(ai, "/connect-agent")).toBe(true);
    expect(isNavItemVisible(donate, phone)).toBe(false);
    expect(isNavItemVisible(donate, desktop)).toBe(true);
  });
});

describe("the floating add button", () => {
  it("shows only where adding a transaction is the main task", () => {
    for (const path of ["/dashboard", "/transactions", "/calendar"]) {
      expect(showsAddButton(path), path).toBe(true);
    }
    for (const path of [
      "/settings",
      "/budgets",
      "/accounts",
      "/reports/advanced",
      "/language",
      "/backup",
    ]) {
      expect(showsAddButton(path), path).toBe(false);
    }
  });
});

describe("the header More menu", () => {
  it("lists pages that exist in the menu config", () => {
    expect(HEADER_MORE_ITEM_IDS.map((id) => findNavItem(id)?.to)).toEqual([
      "/settings",
      "/language",
    ]);
  });
});
