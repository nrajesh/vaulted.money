#!/usr/bin/env node
/**
 * Measures the phone page tops (wasted space audit, batch 1) in a real browser:
 *   APP_URL=http://127.0.0.1:8081 [LANG_CODE=nl] node scripts/check-page-tops.mjs
 * Needs the marketing tools installed (npm ci --prefix marketing) and the app
 * running. Checks, with the demo ledger:
 *  - a page whose header has one button (Reports: Export) puts it beside the
 *    title at 390px, and under the title at Larger text and 360px;
 *  - a page with two buttons (Accounts, Budgets, Upcoming bills) keeps them on
 *    their own row at 360px;
 *  - Upcoming bills has no Reset row: "No filters applied" stays, and Reset is
 *    an icon in the search row only while a filter is set;
 *  - Budgets' select-all is an icon in the search row;
 *  - Calendar's month, year, Today and arrows are one row at 360px;
 *  - nothing overflows sideways, and tap targets are at least 44px.
 * Prints one line per check and exits 1 if any fails. In other languages the
 * single-row checks are reported but may wrap (longer words), which is allowed.
 */
import {
  FIXED_NOW,
  SEED,
  loadChromium,
  openDemoLedger,
  seedRandom,
} from "../marketing/shared/capture.mjs";

const BASE = process.env.APP_URL ?? "http://127.0.0.1:8081";
const LANG = process.env.LANG_CODE ?? "en";
const failures = [];
const report = (ok, label, detail = "") => {
  console.log(
    `${ok ? "ok  " : "FAIL"} ${label}${detail ? `  (${detail})` : ""}`,
  );
  if (!ok) failures.push(label);
};

const browser = await loadChromium();
const sessions = new Map();
const pageFor = async (width, size) => {
  const key = `${width}|${size}`;
  if (sessions.has(key)) return sessions.get(key);
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    isMobile: width <= 430,
    hasTouch: width <= 430,
    colorScheme: "light",
  });
  await context.addInitScript(seedRandom, SEED);
  await context.addInitScript(
    ([textSize, lang]) => {
      localStorage.setItem("vite-ui-theme", "light");
      if (lang !== "en") localStorage.setItem("app-language", lang);
      localStorage.setItem(
        "vm.displayPreferences",
        JSON.stringify({ textSize }),
      );
    },
    [size, LANG],
  );
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_NOW);
  await openDemoLedger(page, BASE);
  sessions.set(key, page);
  return page;
};
const open = async (width, size, route) => {
  const page = await pageFor(width, size);
  await page.goto(BASE + route);
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1200);
  return page;
};
const box = (locator) => locator.first().boundingBox();
const centreY = (b) => b.y + b.height / 2;
const sameRow = (a, b) => Math.abs(centreY(a) - centreY(b)) < 6;
const noSidewaysScroll = async (page, label) => {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  report(over <= 0, `${label}: no sideways overflow`, `${over}px`);
};

// 1. Lone button (Reports: Export): beside the title, wrapping when it must.
for (const route of ["/reports/essential", "/reports/advanced"]) {
  const exportButton = (page) =>
    page.locator("[data-lone-button] button").first();
  let page = await open(390, "default", route);
  let title = await box(page.locator("h1"));
  let button = await box(exportButton(page));
  const shares = !!button && button.y < title.y + title.height - 2;
  // Longer languages may wrap; English must share the row.
  report(
    LANG !== "en" || shares,
    `${route} 390px: Export shares the title's row`,
    `shares=${shares}`,
  );
  report(
    !!button && button.height >= 44,
    `${route} 390px: Export is 44px tall`,
    `${button?.height}px`,
  );
  await noSidewaysScroll(page, `${route} 390px`);

  page = await open(360, "larger", route);
  title = await box(page.locator("h1"));
  button = await box(exportButton(page));
  report(
    !!button && button.y >= title.y + title.height - 2,
    `${route} 360px Larger text: Export wraps under the title`,
  );
  await noSidewaysScroll(page, `${route} 360px Larger text`);
}

// 2. Two buttons stay on their own row at 360px.
for (const route of ["/accounts", "/budgets", "/scheduled"]) {
  const page = await open(360, "default", route);
  const title = await box(page.locator("h1"));
  // The bar is the header row's last child (the title may hold a hint button).
  const first = await box(
    page.locator(".app-page-header-row > div:last-child button"),
  );
  report(
    !!first && first.y >= title.y + title.height - 2,
    `${route} 360px: the two buttons sit under the title`,
  );
  const lone = await page.locator("[data-lone-button]").count();
  report(lone === 0, `${route} 360px: bar is not marked as a lone button`);
  await noSidewaysScroll(page, `${route} 360px`);
  const larger = await open(360, "larger", route);
  await noSidewaysScroll(larger, `${route} 360px Larger text`);
}

// 3. Upcoming bills: no Reset row; an icon only while a filter is set.
{
  const page = await open(390, "default", "/scheduled");
  // Reset is the one icon-only button with this icon, inside the search area.
  const refresh = "button[aria-label][title]:has(svg.lucide-refresh-cw)";
  report(
    (await page.locator(refresh).count()) === 0,
    "scheduled: no Reset button while no filter is set",
  );
  const status = await page
    .locator("[role=group], div")
    .evaluateAll(
      (nodes) =>
        nodes.filter(
          (n) =>
            /no filters applied|geen filters|வடிகட்டி/i.test(n.textContent) &&
            n.children.length <= 1,
        ).length,
    );
  report(status > 0, "scheduled: the filter status row is still mounted");
  // Set a filter the way a saved page filter does, then reload.
  await page.evaluate(() =>
    localStorage.setItem(
      "filter_page_scheduled",
      JSON.stringify({ transactionType: "expense" }),
    ),
  );
  await page.reload();
  await page.waitForTimeout(1500);
  const reset = await box(page.locator(refresh));
  const search = await box(page.getByRole("combobox"));
  report(!!reset, "scheduled: Reset icon shows once a filter is set");
  if (reset && search) {
    report(
      sameRow(reset, search),
      "scheduled: Reset icon is in the search row",
    );
    report(
      reset.width >= 44 && reset.height >= 44,
      "scheduled: Reset icon is 44px",
      `${reset.width}x${reset.height}`,
    );
  }
  const label = await page.locator(refresh).first().getAttribute("aria-label");
  report(!!label, "scheduled: Reset icon has an aria-label", String(label));
  await page.evaluate(() => localStorage.removeItem("filter_page_scheduled"));
}

// 4. Budgets: select-all as an icon in the search row.
{
  const page = await open(360, "default", "/budgets");
  const input = await box(page.locator("input"));
  const select = await box(page.locator("button:has(svg.lucide-list-checks)"));
  report(
    !!input && !!select && sameRow(input, select),
    "budgets 360px: select all is in the search row",
  );
  report(
    !!select && select.width >= 44 && select.height >= 44,
    "budgets 360px: select all is 44px",
    select ? `${select.width}x${select.height}` : "",
  );
  await noSidewaysScroll(page, "budgets 360px");
}

// 5. Calendar: one header row on a phone.
for (const size of ["default", "larger"]) {
  const page = await open(360, size, "/calendar");
  const month = await box(page.locator("button[role=combobox]"));
  const next = await box(page.locator('button[aria-label="Next month"]'));
  const oneRow = !!month && !!next && sameRow(month, next);
  if (size === "default") {
    report(
      LANG !== "en" || oneRow,
      "calendar 360px: month, year, Today and arrows share one row",
    );
  } else {
    report(true, `calendar 360px Larger text: ${oneRow ? "one row" : "wraps"}`);
  }
  await noSidewaysScroll(page, `calendar 360px ${size}`);
}

await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nall checks passed");
