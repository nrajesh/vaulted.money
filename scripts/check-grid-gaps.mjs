#!/usr/bin/env node
/**
 * Measures the gaps the space audit's batch 2 closed, in a real browser with
 * the demo ledger. Exits 1 if one is back.
 *
 *   pnpm exec vite --host 127.0.0.1 --port 5199 &
 *   APP_URL=http://127.0.0.1:5199 node scripts/check-grid-gaps.mjs
 *
 * F3   Budgets at 1280px: cards in a row differ in height by 40px or less.
 * F11  Categories at 1280px: three columns, no pager. Payees: 25 per page.
 * F16  Overview at 1280px and 1600px: the Budget status bar sits right under
 *      the "remaining" line (it was pushed to the card's bottom, 105px away).
 * F18  Transactions at 1280px: the layout switch shares Reset's row.
 * F24  Accounts at 360px, Larger text: Edit sits in the card's top corner.
 */
import {
  FIXED_NOW,
  SEED,
  loadChromium,
  openDemoLedger,
  seedRandom,
} from "../marketing/shared/capture.mjs";

const BASE = process.env.APP_URL ?? "http://127.0.0.1:8081";
const failures = [];
const check = (ok, message) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${message}`);
  if (!ok) failures.push(message);
};

const browser = await loadChromium();
const open = async (width, height, textSize = "default") => {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: width <= 430,
    hasTouch: width <= 430,
    colorScheme: "light",
  });
  await context.addInitScript(seedRandom, SEED);
  await context.addInitScript((size) => {
    localStorage.setItem("vite-ui-theme", "light");
    localStorage.setItem(
      "vm.displayPreferences",
      JSON.stringify({ textSize: size }),
    );
  }, textSize);
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_NOW);
  await openDemoLedger(page, BASE);
  return page;
};
const visit = async (page, route) => {
  await page.goto(BASE + route);
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1200);
};

// F3
{
  const page = await open(1280, 800);
  await visit(page, "/budgets");
  const rows = await page.evaluate(() => {
    const cards = [...document.querySelectorAll("[data-swipe-card]")].map(
      (c) => {
        const r = c.getBoundingClientRect();
        return {
          top: Math.round(r.top + scrollY),
          height: Math.round(r.height),
        };
      },
    );
    const byRow = new Map();
    for (const c of cards)
      byRow.set(c.top, [...(byRow.get(c.top) ?? []), c.height]);
    return [...byRow.values()].filter((heights) => heights.length > 1);
  });
  check(rows.length > 0, `Budgets: ${rows.length} rows of cards found`);
  for (const heights of rows) {
    const spread = Math.max(...heights) - Math.min(...heights);
    check(
      spread <= 40,
      `Budgets row [${heights.join(", ")}]px differs by ${spread}px (max 40)`,
    );
  }
  await page.context().close();
}

// F11
{
  const page = await open(1280, 800);
  await visit(page, "/categories");
  const lefts = await page.evaluate(
    () =>
      new Set(
        [...document.querySelectorAll("li [data-card-name]")].map((n) =>
          Math.round(n.closest("li").getBoundingClientRect().left),
        ),
      ).size,
  );
  check(lefts === 3, `Categories: ${lefts} columns (want 3)`);
  check(
    (await page.getByText(/^Showing \d+ to \d+ of/).count()) === 0,
    "Categories: no pager (the list is shown whole)",
  );
  await visit(page, "/vendors");
  const shown = await page.locator("li [data-card-name]").count();
  check(shown === 25, `Payees: ${shown} on the first page (want 25)`);
  await page.context().close();
}

// F16
for (const width of [1280, 1600]) {
  const page = await open(width, 900);
  await visit(page, "/dashboard");
  const gap = await page.evaluate(() => {
    const title = [...document.querySelectorAll("h2")].find(
      (h) => h.textContent.trim() === "Budget status",
    );
    const card = title.closest("div.rounded-2xl");
    const remaining = [...card.querySelectorAll("p")].find((p) =>
      /remaining|over budget/.test(p.textContent),
    );
    const bar = card.querySelector('[role="progressbar"]');
    return Math.round(
      bar.getBoundingClientRect().top -
        remaining.getBoundingClientRect().bottom,
    );
  });
  check(
    gap <= 20,
    `Overview ${width}px: Budget status bar is ${gap}px under the remaining line (max 20)`,
  );
  await page.context().close();
}

// F18
{
  const page = await open(1280, 800);
  await visit(page, "/transactions");
  const tops = await page.evaluate(() => {
    const top = (el) => Math.round(el.getBoundingClientRect().top);
    const find = (text) =>
      [...document.querySelectorAll("button, label")].find(
        (e) => e.textContent.trim() === text,
      );
    return {
      toggle: top(find("Table")),
      reset: top(find("Reset")),
      exclude: top(find("Exclude transfers")),
    };
  });
  check(
    Math.abs(tops.toggle - tops.reset) <= 6 &&
      Math.abs(tops.toggle - tops.exclude) <= 12,
    `Transactions: layout switch top ${tops.toggle}px, Reset ${tops.reset}px, Exclude transfers ${tops.exclude}px (one row)`,
  );
  await page.context().close();
}

// F24
{
  const page = await open(360, 740, "larger");
  await visit(page, "/accounts");
  const gap = await page.evaluate(() => {
    const edit = document.querySelector('li button[aria-label^="Edit "]');
    const card = edit.closest("li");
    const name = card.querySelector("[data-card-name]");
    return {
      editTop: Math.round(
        edit.getBoundingClientRect().top - card.getBoundingClientRect().top,
      ),
      nameBottom: Math.round(
        name.getBoundingClientRect().bottom - card.getBoundingClientRect().top,
      ),
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
  check(
    gap.editTop < gap.nameBottom - 20,
    `Accounts (Larger text, 360px): Edit starts ${gap.editTop}px from the card top, text ends ${gap.nameBottom}px (same block, not a row of its own)`,
  );
  check(
    gap.overflow <= 0,
    `Accounts (Larger text, 360px): page overflows sideways by ${gap.overflow}px`,
  );
  await page.context().close();
}

await browser.close();
if (failures.length) {
  console.error(`\n${failures.length} gap(s) are back.`);
  process.exit(1);
}
console.log("\nAll gaps stay closed.");
