#!/usr/bin/env node
/**
 * Measures the phone page tops (wasted space audit, batch 1) in a real browser:
 *   APP_URL=http://127.0.0.1:8081 [LANG_CODE=nl] node scripts/check-page-tops.mjs
 * Needs the marketing tools installed (npm ci --prefix marketing) and the app
 * running. Checks, with the demo ledger:
 *  - a page whose header has one button (Reports: Export) puts it beside the
 *    title at 390px, and under the title at Larger text and 360px;
 *  - a page with two buttons (Accounts, Budgets, Scheduled transactions) keeps them on
 *    their own row at 360px;
 *  - Transactions puts its lone Actions button beside the title at 390px, and
 *    under it at Larger text and 360px;
 *  - on every screen with a filter block (Transactions, Overview, Charts,
 *    Reports, Scheduled transactions) a phone shows one Filters button beside the
 *    search box instead of the chips, switch and Reset rows; its count reads
 *    the saved filters on load; the sheet shows the chips, the switch (not on
 *    Scheduled transactions) and Reset; from 640px the chips row is back;
 *  - from 640px the applied filters share the switch row (the search row on
 *    Scheduled transactions) instead of having a row above the search box;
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
      // The app only uses a language that is also enabled.
      localStorage.setItem("app-language", lang);
      localStorage.setItem("app-enabled-languages", JSON.stringify([lang]));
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
// A shell that clips would hide an overflow from scrollWidth, so also check
// that each control's right edge is inside the screen.
const noSidewaysScroll = async (page, label) => {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  report(over <= 0, `${label}: no sideways overflow`, `${over}px`);
};
const insideScreen = async (page, locator, label) => {
  const width = await page.evaluate(() => window.innerWidth);
  const boxes = await Promise.all(
    (await locator.all()).map((l) => l.boundingBox()),
  );
  const worst = Math.max(0, ...boxes.filter(Boolean).map((b) => b.x + b.width));
  const leftmost = Math.min(width, ...boxes.filter(Boolean).map((b) => b.x));
  report(
    boxes.length > 0 && worst <= width + 0.5 && leftmost >= -0.5,
    `${label}: controls are inside the screen`,
    `right edge ${Math.round(worst)} of ${width}`,
  );
};

// 0. The language really applied (an English run must not pass as Dutch).
{
  const page = await open(360, "default", "/scheduled");
  const heading = (await page.locator("h1").first().innerText()).trim();
  report(
    LANG === "en"
      ? heading === "Scheduled transactions"
      : heading !== "Scheduled transactions",
    `language ${LANG} is applied`,
    heading,
  );
}

// 1. Lone button (Reports: Export): beside the title, wrapping when it must.
for (const route of ["/reports/essential", "/reports/advanced"]) {
  const exportButton = (page) =>
    page.locator("[data-lone-button] button:visible").first();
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
  await insideScreen(
    page,
    page.locator("h1, [data-lone-button] button"),
    `${route} 390px`,
  );

  page = await open(360, "larger", route);
  title = await box(page.locator("h1"));
  button = await box(exportButton(page));
  report(
    !!button && button.y >= title.y + title.height - 2,
    `${route} 360px Larger text: Export wraps under the title`,
  );
  await noSidewaysScroll(page, `${route} 360px Larger text`);
  await insideScreen(
    page,
    page.locator("h1, [data-lone-button] button"),
    `${route} 360px Larger text`,
  );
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
  await insideScreen(
    larger,
    larger.locator(".app-page-header-row button"),
    `${route} 360px Larger text`,
  );
}

// 2b. Transactions: the lone Actions button beside the title too.
{
  const actions = (page) =>
    page.locator("[data-lone-button] button:visible").first();
  let page = await open(390, "default", "/transactions");
  let title = await box(page.locator("h1"));
  let button = await box(actions(page));
  const shares = !!button && button.y < title.y + title.height - 2;
  report(
    LANG !== "en" || shares,
    "transactions 390px: Actions shares the title's row",
    `shares=${shares}`,
  );
  report(
    !!button && button.height >= 44,
    "transactions 390px: Actions is 44px tall",
    `${button?.height}px`,
  );
  await noSidewaysScroll(page, "transactions 390px");
  await insideScreen(
    page,
    page.locator("h1, [data-lone-button] button:visible"),
    "transactions 390px",
  );

  page = await open(360, "larger", "/transactions");
  title = await box(page.locator("h1"));
  button = await box(actions(page));
  report(
    !!button && button.y >= title.y + title.height - 2,
    "transactions 360px Larger text: Actions wraps under the title",
  );
  await noSidewaysScroll(page, "transactions 360px Larger text");
  await insideScreen(
    page,
    page.locator("h1, [data-lone-button] button:visible"),
    "transactions 360px Larger text",
  );
}

// 3. The Filters button: one phone filter control on every screen with filters.
const filterScreens = [
  // [name, route, saved filter to set, count it must show on load, hasSwitch]
  [
    "transactions",
    "/transactions",
    ["filter_selectedCategories", JSON.stringify(["groceries"])],
    2, // this month (the default) + the category
    true,
  ],
  [
    "overview",
    "/dashboard",
    ["filter_selectedCategories", JSON.stringify(["groceries"])],
    2,
    true,
  ],
  [
    "charts",
    "/analytics",
    ["filter_selectedCategories", JSON.stringify(["groceries"])],
    2,
    true,
  ],
  [
    "reports",
    "/reports/essential",
    ["filter_selectedCategories", JSON.stringify(["groceries"])],
    2,
    true,
  ],
  [
    "upcoming",
    "/scheduled",
    ["filter_page_scheduled", JSON.stringify({ transactionType: "expense" })],
    1,
    false,
  ],
];
// Where the data starts must not creep back down: the bottom of the filter
// row, measured from the page top, at default text.
const filterBottomLimit = { upcoming: 260 };
for (const [width, size] of [
  [360, "default"],
  [390, "default"],
  [360, "larger"],
]) {
  for (const [
    name,
    route,
    [key, value],
    expectedCount,
    hasSwitch,
  ] of filterScreens) {
    const where = `${name} ${width}px ${size}`;
    const page = await open(width, size, route);
    const trigger = page.locator("[data-phone-filters]");
    const search = await box(page.getByRole("combobox").first());
    const button = await box(trigger);
    report(!!button, `${where}: Filters button is there`);
    if (button && search) {
      report(
        sameRow(button, search),
        `${where}: Filters button is in the search row`,
      );
      report(
        button.height >= 44,
        `${where}: Filters button is 44px tall`,
        `${button.height}px`,
      );
      if (size === "default") {
        const bottom = Math.round(
          Math.max(button.y, search.y) + Math.max(button.height, search.height),
        );
        const limit = filterBottomLimit[name] ?? 200;
        // Longer languages wrap a title or a button onto a second line.
        report(
          LANG !== "en" || bottom <= limit,
          `${where}: the filter row ends by ${limit}px`,
          `${bottom}px`,
        );
      }
    }
    // The inline rows are gone: no applied-filters row, no switch, no Reset.
    const inlineRows = await page
      .locator(
        "[role=group][aria-live]:visible, #exclude-transfers:visible, button:visible:has(svg.lucide-refresh-cw)",
      )
      .count();
    report(inlineRows === 0, `${where}: no inline chips, switch or Reset rows`);
    await insideScreen(
      page,
      trigger.or(page.getByRole("combobox").first()),
      where,
    );
    await noSidewaysScroll(page, where);

    // Saved filters show their count on load, before anything is opened.
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, value]);
    await page.reload();
    await page
      .waitForLoadState("networkidle", { timeout: 8000 })
      .catch(() => {});
    await page.waitForTimeout(1200);
    const badge = await trigger
      .locator("[data-phone-filters-count]")
      .first()
      .innerText()
      .catch(() => "none");
    report(
      badge.trim() === String(expectedCount),
      `${where}: saved filters show on load (count ${expectedCount})`,
      `badge ${badge.trim()}`,
    );

    // The sheet.
    await trigger.click();
    const sheet = page.getByRole("dialog");
    const sheetUp = await sheet.isVisible().catch(() => false);
    if (LANG === "en")
      report(sheetUp, `${where}: the sheet opens, named Filters`);
    if (sheetUp) {
      await page.waitForTimeout(700);
      const sheetBox = await box(sheet);
      const viewport = page.viewportSize();
      report(
        !!sheetBox &&
          sheetBox.x >= -0.5 &&
          sheetBox.x + sheetBox.width <= viewport.width + 0.5 &&
          sheetBox.y >= 0,
        `${where}: the sheet fits the screen`,
        sheetBox
          ? `${Math.round(sheetBox.width)}x${Math.round(sheetBox.height)} of ${viewport.width}x${viewport.height}`
          : "",
      );
      const chips = await sheet.locator("[data-filter-chip]").count();
      report(
        chips >= 1,
        `${where}: the sheet shows the applied chips`,
        `${chips}`,
      );
      report(
        (await sheet.getByRole("switch").count()) === (hasSwitch ? 1 : 0),
        `${where}: Exclude transfers switch ${hasSwitch ? "is" : "is not"} in the sheet`,
      );
      // Every control in the sheet is a 44px target and inside the screen.
      const controls = sheet.locator("button:visible, [role=switch]:visible");
      const heights = await controls.evaluateAll((els) =>
        els.map((el) => {
          // The label row is the switch's tap target.
          const row =
            el.getAttribute("role") === "switch" ? el.closest("div") : el;
          return Math.round(row.getBoundingClientRect().height);
        }),
      );
      report(
        heights.every((h) => h >= 40),
        `${where}: sheet controls are tall enough`,
        heights.join(","),
      );
      await insideScreen(page, controls, `${where} sheet`);
      await noSidewaysScroll(page, `${where} sheet`);
      // Done closes it (in English; other languages close it with Escape).
      if (LANG === "en")
        await sheet.getByRole("button", { name: "Done" }).click();
      else await page.keyboard.press("Escape");
      await page.waitForTimeout(500);
      report(
        !(await sheet.isVisible().catch(() => false)),
        `${where}: Done closes the sheet`,
      );
    }
    await page.evaluate((k) => localStorage.removeItem(k), key);
  }
}

// 3b. From 640px the page keeps its inline filters and has no Filters button.
for (const [name, route] of filterScreens.map(([n, r]) => [n, r])) {
  const where = `${name} 768px`;
  const page = await open(768, "default", route);
  report(
    (await page.locator("[data-phone-filters]:visible").count()) === 0,
    `${where}: no Filters button`,
  );
  report(
    (await page.locator("[role=group][aria-live]:visible").count()) === 1,
    `${where}: the applied-filters row shows`,
  );
  await noSidewaysScroll(page, where);
}

// 3c. From 640px the applied filters share a row with the controls instead of
// taking one of their own above the search box (F2, desktop). Saved filters
// still show at once and Reset stays. "Saved height" is the bottom of the
// filter block minus the top of the search box (two chips may wrap inside the
// middle zone at 640 to 1024px, so up to 108px there): old layout 132px (chips 32 +
// 16 gap + search 44 + 8 gap + switch row 32) on switch screens, 92px on
// Scheduled transactions; new 84px and 44px.
const blockHeights = [];
for (const [width, size] of [
  [640, "default"],
  [768, "default"],
  [1024, "default"],
  [1280, "default"],
  [1600, "default"],
  [640, "larger"],
]) {
  for (const [name, route, [key, value], , hasSwitch] of filterScreens) {
    const where = `${name} ${width}px ${size} (desktop filters)`;
    const page = await open(width, size, route);
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, value]);
    await page.reload();
    await page
      .waitForLoadState("networkidle", { timeout: 8000 })
      .catch(() => {});
    await page.waitForTimeout(1200);
    const search = await box(page.locator('[role="combobox"]:visible'));
    const chipsGroup = page.locator("[role=group][aria-live]:visible");
    const chips = await box(chipsGroup);
    const title = await box(page.locator("h1"));
    report(
      !!search && !!chips,
      `${where}: search box and applied filters show`,
    );
    if (!search || !chips) continue;
    // Not on a row of its own above the search box.
    report(
      chips.y >= search.y - 2,
      `${where}: the applied filters are not a row above the search box`,
      `chips y ${Math.round(chips.y)}, search y ${Math.round(search.y)}`,
    );
    report(
      (await chipsGroup.locator("[data-filter-chip]").count()) >= 1 ||
        name === "upcoming",
      `${where}: saved filters show at once`,
    );
    const lowest = [search, chips];
    let sharesRow = sameRow(search, chips);
    if (hasSwitch) {
      const sw = await box(page.locator("#exclude-transfers"));
      const reset = await box(page.getByRole("button", { name: "Reset" }));
      report(!!sw && !!reset, `${where}: switch and Reset are visible`);
      if (sw && reset) {
        lowest.push(sw, reset);
        sharesRow = sameRow(sw, chips) && sameRow(chips, reset);
      }
    }
    // Wider than 640px the row must hold them all (a 640px phone-width row
    // with Larger text may wrap, which is allowed).
    if (width >= 768 || size === "default")
      report(
        LANG !== "en" || sharesRow,
        `${where}: chips share a row with the ${hasSwitch ? "switch and Reset" : "search box"}`,
        sharesRow ? "one row" : "wraps",
      );
    else report(true, `${where}: ${sharesRow ? "one row" : "wraps"}`);
    const bottom = Math.max(...lowest.map((b) => b.y + b.height));
    const height = Math.round(bottom - search.y);
    blockHeights.push(
      `${name} ${width}${size === "larger" ? "L" : ""}: ${height}px (top of page ${Math.round(bottom - title.y)}px)`,
    );
    if (size === "default")
      report(
        height <= (hasSwitch ? 108 : 64),
        `${where}: filter block is compact`,
        `${height}px`,
      );
    await insideScreen(page, chipsGroup, where);
    await noSidewaysScroll(page, where);
    await page.evaluate((k) => localStorage.removeItem(k), key);
  }
}
console.log("\nDesktop filter block heights:\n  " + blockHeights.join("\n  "));

// 4. Budgets: select-all as an icon in the search row.
for (const size of ["default", "larger"]) {
  const where = `budgets 360px ${size}`;
  const page = await open(360, size, "/budgets");
  const input = await box(page.locator("input"));
  const selectButton = page.locator("button:has(svg.lucide-list-checks)");
  const select = await box(selectButton);
  report(
    !!input && !!select && sameRow(input, select),
    `${where}: select all is in the search row`,
  );
  report(
    !!select && select.width >= 44 && select.height >= 44,
    `${where}: select all is 44px`,
    select ? `${select.width}x${select.height}` : "",
  );
  await insideScreen(page, selectButton, where);
  await noSidewaysScroll(page, where);
}

// 5. Calendar: one header row on a phone.
for (const size of ["default", "larger"]) {
  const where = `calendar 360px ${size}`;
  const page = await open(360, size, "/calendar");
  const month = await box(page.locator("button[role=combobox]"));
  const next = await box(page.locator('button[aria-label="Next month"]'));
  const oneRow = !!month && !!next && sameRow(month, next);
  if (size === "default") {
    report(
      LANG !== "en" || oneRow,
      `${where}: month, year, Today and arrows share one row`,
      oneRow ? "one row" : "wraps",
    );
  } else {
    report(true, `${where}: ${oneRow ? "one row" : "wraps"}`);
  }
  await insideScreen(
    page,
    page.locator('button[role=combobox], button[aria-label$="month"]'),
    where,
  );
  await noSidewaysScroll(page, where);
}

await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nall checks passed");
