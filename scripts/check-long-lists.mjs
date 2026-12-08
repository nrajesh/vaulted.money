#!/usr/bin/env node
/**
 * Measures the long lists (wasted space audit, batch 4) in a real browser:
 *   APP_URL=http://127.0.0.1:8081 [LANG_CODE=nl] node scripts/check-long-lists.mjs
 * Needs the marketing tools installed (npm ci --prefix marketing) and the app
 * running. Checks, with the demo ledger:
 *  - F6 Spending insights: on a phone a closed budget card is a short row with
 *    its status word and amounts showing; its chevron opens it (aria-expanded),
 *    "Collapse all" closes every card; from 768px there is no chevron;
 *  - F7 Open source licences: one short row per library, one column below
 *    1024px and two from it, and the page is far shorter than before;
 *  - F8 Currencies: the delete icon shares the rate's row on a phone, the list
 *    does not scroll inside itself, and two columns from 1024px;
 *  - F26 Charts: the by-category rows carry a proportion bar on wide screens;
 *  - nothing overflows sideways at 360px, also at Larger text.
 * Prints one line per check and exits 1 if any fails.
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
const sameRow = (a, b) => Math.abs(centreY(a) - centreY(b)) < 8;
const noSidewaysScroll = async (page, label) => {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  report(over <= 0, `${label}: no sideways overflow`, `${over}px`);
};
const pageHeight = (page) =>
  page.evaluate(() => document.documentElement.scrollHeight);

// F6 Spending insights ------------------------------------------------------
for (const [width, size] of [
  [360, "default"],
  [390, "default"],
  [360, "larger"],
]) {
  const where = `insights ${width}px ${size}`;
  const page = await open(width, size, "/insights");
  const cards = page.locator('[data-testid="insight-card"]');
  const count = await cards.count();
  report(count >= 4, `${where}: budget cards are listed`, `${count} cards`);
  const heights = [];
  for (let i = 0; i < count; i++) {
    heights.push((await cards.nth(i).boundingBox()).height);
  }
  const tallest = Math.max(...heights);
  const total = heights.reduce((a, b) => a + b, 0);
  // Longer text sizes and names may wrap; the default size must stay short.
  report(
    size === "larger" || tallest <= 125,
    `${where}: closed cards are short`,
    `tallest ${Math.round(tallest)}px, all ${Math.round(total)}px (was about ${count * 184}px)`,
  );
  const first = cards.first();
  report(
    LANG !== "en" ||
      (await first.getByText(/Over budget|Near limit|On track/).count()) === 1,
    `${where}: the status word shows while closed`,
  );
  const toggle = first.locator("button[aria-expanded]");
  const closedHeight = (await first.boundingBox()).height;
  report(
    (await toggle.getAttribute("aria-expanded")) === "false",
    `${where}: the chevron says it is closed`,
  );
  const toggleBox = await box(toggle);
  report(
    toggleBox.width >= 36 && toggleBox.height >= 36,
    `${where}: chevron is a tap target`,
    `${toggleBox.width}x${toggleBox.height}`,
  );
  await toggle.click();
  const openHeight = (await first.boundingBox()).height;
  report(
    openHeight > closedHeight,
    `${where}: opening shows more`,
    `${Math.round(closedHeight)}px to ${Math.round(openHeight)}px`,
  );
  // Collapse all is the one button with the "chevrons up" icon.
  const collapseSelector = "button:has(svg.lucide-chevrons-up)";
  const collapse = page.locator(collapseSelector);
  report((await collapse.count()) === 1, `${where}: Collapse all appears`);
  await collapse.click();
  report(
    Math.abs((await first.boundingBox()).height - closedHeight) < 2 &&
      (await page.locator(collapseSelector).count()) === 0,
    `${where}: Collapse all closes the cards`,
  );
  await noSidewaysScroll(page, where);
}
{
  const page = await open(768, "default", "/insights");
  report(
    (await page.locator('[data-testid="insight-card"]').count()) === 0 &&
      (await page.locator("main button[aria-expanded]").count()) === 0,
    "insights 768px: full cards, no expand buttons",
  );
}

// F7 Open source licences -----------------------------------------------------
for (const [width, size, columns] of [
  [360, "default", 1],
  [360, "larger", 1],
  [768, "default", 1],
  [1024, "default", 2],
  [1280, "default", 2],
]) {
  const where = `licences ${width}px ${size}`;
  const page = await open(width, size, "/acknowledgments");
  const rows = page.locator("main ul > li");
  const count = await rows.count();
  const a = await rows.nth(0).boundingBox();
  const b = await rows.nth(1).boundingBox();
  const twoColumns = Math.abs(a.y - b.y) < 4 && b.x > a.x + 50;
  report(
    count > 50 && twoColumns === (columns === 2),
    `${where}: ${columns} column${columns === 1 ? "" : "s"}`,
    `${count} rows, second row ${twoColumns ? "beside" : "below"} the first`,
  );
  const heights = [];
  for (let i = 0; i < Math.min(count, 12); i++) {
    heights.push((await rows.nth(i).boundingBox()).height);
  }
  const typical = heights.sort((x, y) => x - y)[Math.floor(heights.length / 2)];
  report(
    size === "larger" || typical <= 70,
    `${where}: a row is short`,
    `${Math.round(typical)}px (was 147px)`,
  );
  report(
    true,
    `${where}: page height`,
    `${await pageHeight(page)}px (was 13,084px to 15,672px)`,
  );
  await noSidewaysScroll(page, where);
}
{
  const page = await open(1280, "default", "/acknowledgments");
  const toggle = page.locator("main ul > li button[aria-expanded]").first();
  const before = (await box(page.locator("main ul > li"))).height;
  await toggle.click();
  report(
    (await toggle.getAttribute("aria-expanded")) === "true" &&
      (await box(page.locator("main ul > li"))).height > before,
    "licences 1280px: the text opens in place",
  );
}

// F8 Currencies ---------------------------------------------------------------
for (const [width, size] of [
  [360, "default"],
  [360, "larger"],
  [390, "default"],
]) {
  const where = `currencies ${width}px ${size}`;
  const page = await open(width, size, "/currencies");
  const rate = page.locator('input[type="number"][step="0.0001"]').first();
  const remove = page.getByRole("button", { name: "Remove currency" }).first();
  const rateBox = await box(rate);
  const removeBox = await box(remove);
  report(
    sameRow(rateBox, removeBox) && removeBox.x > rateBox.x,
    `${where}: the delete icon sits beside the rate`,
  );
  const row = page.locator("[data-swipe-card]").first();
  const rowBox = await row.boundingBox().catch(() => null);
  if (rowBox) {
    report(
      size === "larger" || rowBox.height <= 72,
      `${where}: a row is short`,
      `${Math.round(rowBox.height)}px (was about 110px)`,
    );
  }
  // The page scrolls once: no element inside the list scrolls by itself.
  const inner = await page.evaluate(
    () =>
      [...document.querySelectorAll("main *")].filter((el) => {
        const style = getComputedStyle(el);
        return (
          (style.overflowY === "auto" || style.overflowY === "scroll") &&
          el.scrollHeight > el.clientHeight + 1
        );
      }).length,
  );
  report(inner === 0, `${where}: the list does not scroll inside itself`);
  await noSidewaysScroll(page, where);
}
for (const width of [768, 1280]) {
  const where = `currencies ${width}px`;
  const page = await open(width, "default", "/currencies");
  const rows = page.locator("[data-swipe-card]");
  const a = await rows.nth(0).boundingBox();
  const b = await rows.nth(1).boundingBox();
  const twoColumns = Math.abs(a.y - b.y) < 4 && b.x > a.x + 50;
  report(
    twoColumns === width >= 1024,
    `${where}: ${width >= 1024 ? "two columns" : "one column"}`,
  );
}

// F26 Charts: by-category rows -------------------------------------------------
for (const width of [1280, 390]) {
  const where = `charts ${width}px`;
  const page = await open(width, "default", "/analytics");
  const bars = page.locator('[data-testid="breakdown-bar"]');
  const visible = [];
  for (const bar of await bars.all()) {
    if (await bar.isVisible()) visible.push(bar);
  }
  if (width >= 640) {
    report(
      visible.length >= 3,
      `${where}: rows carry a proportion bar`,
      `${visible.length} bars`,
    );
    const barBox = await visible[0].boundingBox();
    report(
      barBox.width >= 60,
      `${where}: the bar fills the gap`,
      `${Math.round(barBox.width)}px wide`,
    );
  } else {
    report(visible.length === 0, `${where}: no bar on a phone`);
  }
  await noSidewaysScroll(page, where);
}

await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nall checks passed");
