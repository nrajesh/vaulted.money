#!/usr/bin/env node
/**
 * Measures the tablet and wide fixes (wasted space audit, batch 6) in a real
 * browser:
 *   APP_URL=http://127.0.0.1:8081 [LANG_CODE=nl] node scripts/check-tablet-wide.mjs
 * Needs the marketing tools installed (npm ci --prefix marketing) and the app
 * running. Checks, with the demo ledger:
 *  - F12 Transactions at 768px: two cards per row, one column on a phone;
 *  - F14 Transaction cards on a phone: the "..." menu shares the amount's
 *    line and the tags use the card's full width;
 *  - F15 Scheduled transactions cards on a phone: one short fixed layout;
 *  - F19 Scheduled transactions table at 768 and 1024px: the date stays on one line;
 *  - F25 Create budget on desktop: two columns, no scrolling inside the box;
 *  - F27 Homepage: no empty slot in the video grid, the film sits higher on a
 *    phone;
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
const pageFor = async (width, size, theme = "light") => {
  const key = `${width}|${size}|${theme}`;
  if (sessions.has(key)) return sessions.get(key);
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    isMobile: width <= 430,
    hasTouch: width <= 430,
    colorScheme: theme,
  });
  await context.addInitScript(seedRandom, SEED);
  await context.addInitScript(
    ([textSize, lang, themeName]) => {
      localStorage.setItem("vite-ui-theme", themeName);
      localStorage.setItem("app-language", lang);
      localStorage.setItem("app-enabled-languages", JSON.stringify([lang]));
      localStorage.setItem(
        "vm.displayPreferences",
        JSON.stringify({ textSize }),
      );
    },
    [size, LANG, theme],
  );
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_NOW);
  await openDemoLedger(page, BASE);
  sessions.set(key, page);
  return page;
};
const open = async (width, size, route, theme) => {
  const page = await pageFor(width, size, theme);
  await page.goto(BASE + route);
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1200);
  return page;
};
const noSidewaysScroll = async (page, label) => {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  report(over <= 0, `${label}: no sideways overflow`, `${over}px`);
};
const centreY = (b) => b.y + b.height / 2;

// F12 Transactions: two cards per row from 640px ---------------------------
for (const [width, expectTwo] of [
  [360, false],
  [768, true],
]) {
  const where = `transactions ${width}px`;
  const page = await open(width, "default", "/transactions");
  const cards = page.locator(
    '[data-testid="transaction-card-list"] [data-swipe-card]',
  );
  const count = await cards.count();
  report(count >= 4, `${where}: cards are listed`, `${count} cards`);
  const a = await cards.nth(0).boundingBox();
  const b = await cards.nth(1).boundingBox();
  const twoColumns = Math.abs(a.y - b.y) < 4 && b.x > a.x + 100;
  report(
    twoColumns === expectTwo,
    `${where}: ${expectTwo ? "two cards per row" : "one column"}`,
    `card ${Math.round(a.width)}px wide`,
  );
  if (expectTwo) {
    const last = await cards.nth(Math.min(count, 10) - 1).boundingBox();
    report(
      last.y + last.height - a.y < 1100,
      `${where}: ten cards take less than 1,100px`,
      `${Math.round(last.y + last.height - a.y)}px (was about 1,500px)`,
    );
  }
  await noSidewaysScroll(page, where);
}

// F14 Transaction card on a phone --------------------------------------------
for (const [width, size] of [
  [360, "default"],
  [390, "default"],
  [360, "larger"],
]) {
  const where = `transaction card ${width}px ${size}`;
  const page = await open(width, size, "/transactions");
  const cards = page.locator(
    '[data-testid="transaction-card-list"] [data-swipe-card]',
  );
  const heights = [];
  let menuOnAmountLine = 0;
  let tagsFullWidth = 0;
  let measured = 0;
  for (let i = 0; i < Math.min(await cards.count(), 10); i++) {
    const card = cards.nth(i);
    const cardBox = await card.boundingBox();
    heights.push(cardBox.height);
    const menu = await card
      .locator('button[aria-haspopup="menu"]')
      .first()
      .boundingBox();
    const amount = await card.locator("div.tabular-nums").first().boundingBox();
    if (menu && amount) {
      measured++;
      if (Math.abs(centreY(menu) - centreY(amount)) < 14) menuOnAmountLine++;
    }
    // The tag row's right edge reaches the card's right padding (it used to
    // stop at the amount column, about 40px short).
    const tags = await card.locator("span.uppercase").first().boundingBox();
    const tagRow = await card
      .locator("span.uppercase")
      .first()
      .evaluate((el) => el.parentElement.getBoundingClientRect().right);
    if (tags && cardBox.x + cardBox.width - tagRow <= 24) tagsFullWidth++;
  }
  const total = heights.reduce((x, y) => x + y, 0);
  report(
    menuOnAmountLine === measured,
    `${where}: the menu shares the amount's line`,
    `${menuOnAmountLine} of ${measured}`,
  );
  report(
    tagsFullWidth === measured,
    `${where}: tags use the card's full width`,
    `${tagsFullWidth} of ${measured}`,
  );
  console.log(
    `     ten cards ${Math.round(total)}px, tallest ${Math.round(Math.max(...heights))}px`,
  );
  await noSidewaysScroll(page, where);
}

// F15 Scheduled transactions cards on a phone ----------------------------------------
for (const [width, size] of [
  [360, "default"],
  [390, "default"],
  [360, "larger"],
]) {
  const where = `scheduled transactions cards ${width}px ${size}`;
  const page = await open(width, size, "/scheduled");
  const cards = page.locator("[data-swipe-card]");
  const count = Math.min(await cards.count(), 10);
  report(count >= 4, `${where}: cards are listed`, `${count} cards`);
  const heights = [];
  let amountsOnOneLine = 0;
  for (let i = 0; i < count; i++) {
    heights.push((await cards.nth(i).boundingBox()).height);
    const facts = await cards
      .nth(i)
      .locator("[data-schedule-facts]")
      .boundingBox();
    // Date, repeat and account take at most two lines at the default size.
    if (facts.height <= 46) amountsOnOneLine++;
  }
  const tallest = Math.max(...heights);
  const total = heights.reduce((x, y) => x + y, 0);
  report(
    size === "larger" || (tallest <= 150 && total / count <= 130),
    `${where}: cards are short`,
    `tallest ${Math.round(tallest)}px, ten cards ${Math.round(total)}px (was 170 to 215px each, ten cards about 1,900px)`,
  );
  if (size === "default" && LANG === "en") {
    report(
      amountsOnOneLine === count,
      `${where}: date, repeat and account take two lines at most`,
      `${amountsOnOneLine} of ${count}`,
    );
  }
  await noSidewaysScroll(page, where);
}

// F19 Scheduled transactions table: the date stays on one line ----------------------
for (const width of [768, 1024]) {
  const where = `scheduled transactions table ${width}px`;
  const page = await open(width, "default", "/scheduled");
  const rows = page.locator("table tbody tr");
  const count = Math.min(await rows.count(), 10);
  let wrapped = 0;
  let tallest = 0;
  for (let i = 0; i < count; i++) {
    const cell = rows.nth(i).locator("td").nth(1);
    // The first text node of the date cell must sit on one line.
    const lines = await cell.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.firstChild);
      return range.getClientRects().length;
    });
    if (lines > 1) wrapped++;
    tallest = Math.max(tallest, (await rows.nth(i).boundingBox()).height);
  }
  report(wrapped === 0, `${where}: no date wraps`, `${wrapped} of ${count}`);
  report(
    tallest <= (LANG === "en" ? 90 : 105),
    `${where}: rows are short`,
    `tallest row ${Math.round(tallest)}px (was up to 113px)`,
  );
  await noSidewaysScroll(page, where);
}

// F25 Create budget dialog ----------------------------------------------------
// The button is found by its English name, so other languages skip this part.
for (const [width, twoColumns] of LANG !== "en"
  ? []
  : [
      [1280, true],
      [1024, true],
      [768, false],
    ]) {
  const where = `create budget ${width}px`;
  const page = await open(width, "default", "/budgets");
  await page
    .getByRole("button", { name: /Create budget/i })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await page.waitForTimeout(500);
  const box = await dialog.boundingBox();
  const scrolls = await dialog.evaluate(
    (el) => el.scrollHeight > el.clientHeight + 1,
  );
  const form = await dialog
    .locator("form")
    .first()
    .evaluate((el) => {
      const columns =
        getComputedStyle(el).gridTemplateColumns.split(" ").length;
      return columns;
    });
  report(
    (form === 2) === twoColumns,
    `${where}: ${twoColumns ? "two columns" : "one column"}`,
    `box ${Math.round(box.width)} by ${Math.round(box.height)}px`,
  );
  if (twoColumns) {
    report(!scrolls, `${where}: nothing scrolls inside the box`);
    report(
      box.height <= 640,
      `${where}: the box is shorter`,
      `${Math.round(box.height)}px (was 720px and scrolling)`,
    );
  }
  await page.keyboard.press("Escape");
}

// F27 Homepage ---------------------------------------------------------------
for (const width of [1280, 360]) {
  const where = `homepage ${width}px`;
  const page = await open(width, "default", "/");
  const items = page.locator("#demos ul > li");
  const count = await items.count();
  report(
    count % 3 === 0,
    `${where}: the video grid has no empty slot`,
    `${count} tiles`,
  );
  const tile = page
    .locator("#demos")
    .getByRole("link", { name: /demo data|demo/i });
  report((await tile.count()) >= 1, `${where}: a "Try it" tile fills the slot`);
  if (width === 1280) {
    const a = await items.nth(3).boundingBox();
    const b = await items.nth(5).boundingBox();
    report(
      Math.abs(a.y - b.y) < 4,
      `${where}: the last row is full`,
      `slot at ${Math.round(b.x)}px`,
    );
  } else {
    const film = await page.locator("main video").first().boundingBox();
    report(
      film.y <= 470,
      `${where}: the film starts higher`,
      `top at ${Math.round(film.y)}px of 800 (was about 490px of 740)`,
    );
    await noSidewaysScroll(page, where);
  }
}

await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nall checks passed");
