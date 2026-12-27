#!/usr/bin/env node
/**
 * Measures the Settings family (wasted space audit, batch 5) in a real browser:
 *   APP_URL=http://127.0.0.1:8081 [LANG_CODE=nl] [CHECK_THEME=dark] node scripts/check-settings-space.mjs
 * Needs the marketing tools installed (npm ci --prefix marketing) and the app
 * running. Checks, with the demo ledger:
 *  F9  the ledger list: the first ledger starts in the top 40% of a phone
 *      screen (about 36% in practice, was 62%), "Manage" sits in the search row, three columns from 1280px;
 *  F10 Settings: content starts where the tab strip starts, two columns from
 *      1024px, one scrolling tab row on a phone (wrapping at Larger text);
 *  F21 Your data and Settings: buttons share rows on a phone;
 *  F22 AI and agents: one card holds the switch and the "AI is off" message;
 *  F23 Backup: no card that only says "No active backups."; the line sits
 *      inside the create card and the password shares the fields' row.
 * Prints one line per check, with the measured numbers, and exits 1 if a
 * check fails. In other languages the single-row checks are reported but may
 * wrap (longer words), which is allowed.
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
const THEME = process.env.CHECK_THEME ?? "light";
const failures = [];
const report = (ok, label, detail = "") => {
  console.log(
    `${ok ? "ok  " : "FAIL"} ${label}${detail ? `  (${detail})` : ""}`,
  );
  if (!ok) failures.push(label);
};
// English must keep a single row; longer languages may wrap.
const reportEnglishOnly = (ok, label, detail = "") =>
  report(LANG !== "en" || ok, label, detail);

const browser = await loadChromium();
const sessions = new Map();
const pageFor = async (width, size, height = 800) => {
  const key = `${width}|${size}|${height}`;
  if (sessions.has(key)) return sessions.get(key);
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: width <= 430,
    hasTouch: width <= 430,
    colorScheme: THEME,
  });
  await context.addInitScript(seedRandom, SEED);
  await context.addInitScript(
    ([textSize, lang, theme]) => {
      localStorage.setItem("vite-ui-theme", theme);
      localStorage.setItem("app-language", lang);
      localStorage.setItem("app-enabled-languages", JSON.stringify([lang]));
      localStorage.setItem(
        "vm.displayPreferences",
        JSON.stringify({ textSize }),
      );
    },
    [size, LANG, THEME],
  );
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_NOW);
  await openDemoLedger(page, BASE);
  sessions.set(key, page);
  return page;
};
const open = async (width, size, route, height) => {
  const page = await pageFor(width, size, height);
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
// Distinct left edges (rounded) of the ledger cards = the columns.
const ledgerCardTops = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("h2 button[data-swipe-surface]")]
      .map((b) => b.closest("[class*='rounded-2xl']"))
      .filter(Boolean)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          x: Math.round(r.x),
          y: Math.round(r.y),
          w: Math.round(r.width),
        };
      }),
  );

// 0. The language really applied.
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

// F9. Ledger list.
for (const [width, height] of [
  [360, 740],
  [390, 844],
  [768, 1024],
  [1280, 800],
  [1600, 900],
]) {
  const where = `ledgers ${width}px`;
  const page = await open(width, "default", "/ledgers", height);
  const cards = await ledgerCardTops(page);
  const first = cards[0];
  report(!!first, `${where}: the demo ledger is listed`);
  if (!first) continue;
  const share = first.y / height;
  // The share of the screen above the first ledger. The audit measured 62%
  // to 66%; the compact heading brings it to about a third on a phone.
  const limit = width <= 430 ? 0.4 : 0.34;
  report(
    share <= limit,
    `${where}: first ledger starts in the top ${Math.round(limit * 100)}% of the screen`,
    `y ${first.y} of ${height} (${Math.round(share * 100)}%)`,
  );
  // Structural selectors, so every language is measured the same way.
  const search = await box(page.locator("input[placeholder]"));
  const manage = await box(
    page.locator("div.flex.items-center.gap-2:has(> div > input) > button"),
  );
  {
    report(
      !!search && !!manage && sameRow(search, manage),
      `${where}: Manage is in the search row`,
      manage && search
        ? `${Math.round(manage.y)} vs ${Math.round(search.y)}`
        : "",
    );
  }
  if (manage)
    report(
      manage.height >= 36,
      `${where}: Manage is tall enough to tap`,
      `${Math.round(manage.height)}px`,
    );
  if (width >= 1280) {
    const columns = new Set(cards.map((c) => c.x)).size;
    report(
      columns === 3 || cards.length < 3,
      `${where}: ledgers sit in three columns`,
      `${columns} column(s), ${cards.length} ledger(s)`,
    );
  }
  if (width >= 1280 && first) {
    report(
      first.w >= 300,
      `${where}: a ledger card is wide enough for its name`,
      `${first.w}px`,
    );
  }
  // "Last opened ..." stays on one line.
  const lastOpened = page.locator("span:has-text('Last opened')").first();
  if (LANG === "en" && (await lastOpened.count())) {
    const lines = await lastOpened.evaluate((el) => {
      const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 20;
      return Math.round(el.getBoundingClientRect().height / lineHeight);
    });
    report(
      lines === 1,
      `${where}: "Last opened" is on one line`,
      `${lines} line(s)`,
    );
  }
  await noSidewaysScroll(page, where);
}
{
  const page = await open(360, "larger", "/ledgers", 740);
  await noSidewaysScroll(page, "ledgers 360px Larger text");
  await insideScreen(
    page,
    page.locator("button, input"),
    "ledgers 360px Larger text",
  );
}

// F10. Settings.
for (const width of [768, 1024, 1280, 1600]) {
  const where = `settings ${width}px`;
  const page = await open(width, "default", "/settings", 900);
  const tabs = await box(page.locator("nav.overflow-x-auto"));
  const title = await box(page.locator("h1"));
  report(
    !!tabs && !!title && Math.abs(tabs.x - title.x) <= 24,
    `${where}: the title starts where the tab strip starts`,
    tabs && title
      ? `tabs x ${Math.round(tabs.x)}, title x ${Math.round(title.x)}`
      : "",
  );
  const sections = page.locator("section[aria-labelledby^='settings-']");
  const one = await box(sections.nth(0));
  const two = await box(sections.nth(1));
  if (one && two) {
    const side = Math.abs(one.y - two.y) < 8;
    report(
      width >= 1024 ? side : !side,
      `${where}: ${width >= 1024 ? "the two sections sit side by side" : "the two sections are stacked"}`,
      `y ${Math.round(one.y)} and ${Math.round(two.y)}`,
    );
    if (width >= 1024) {
      report(
        one.width >= 320 && two.width >= 320,
        `${where}: both columns are wide enough`,
        `${Math.round(one.width)}px and ${Math.round(two.width)}px`,
      );
    }
  }
  await noSidewaysScroll(page, where);
}
for (const [size, label] of [
  ["default", "default text"],
  ["larger", "Larger text"],
]) {
  const where = `settings 360px ${label}`;
  const page = await open(360, size, "/settings", 740);
  const nav = page.locator("nav.overflow-x-auto");
  const tabs = await box(nav);
  const firstTab = await box(nav.locator("a"));
  const rows = await nav.locator("a").evaluateAll((links) => {
    const tops = new Set(
      links.map((l) => Math.round(l.getBoundingClientRect().y)),
    );
    return tops.size;
  });
  if (size === "default") {
    report(
      rows === 1,
      `${where}: the tab strip is one row`,
      `${rows} row(s), ${Math.round(tabs?.height ?? 0)}px tall`,
    );
    // The selected tab is scrolled into view.
    const current = await box(nav.locator("a[aria-current=page]"));
    report(
      !!current && current.x >= -0.5 && current.x + current.width <= 360.5,
      `${where}: the selected tab is in view`,
      current
        ? `x ${Math.round(current.x)}-${Math.round(current.x + current.width)}`
        : "",
    );
    report(
      !!tabs && tabs.height <= 52,
      `${where}: the strip is about 50px (was 78px)`,
      `${Math.round(tabs?.height ?? 0)}px`,
    );
    // A tab's tap area is 44px or more: probe 21px above and below its
    // centre. The row scrolls, so it also clips; check nothing is cut off.
    const probe = async (dy) =>
      firstTab
        ? page.evaluate(
            ([x, y]) => !!document.elementFromPoint(x, y)?.closest("nav a"),
            [
              firstTab.x + firstTab.width / 2,
              firstTab.y + firstTab.height / 2 + dy,
            ],
          )
        : false;
    const hit = (await probe(-21)) && (await probe(21));
    const clipped = await nav.evaluate(
      (el) => el.scrollHeight - el.clientHeight,
    );
    report(
      clipped <= 0,
      `${where}: the strip does not scroll up and down`,
      `${clipped}px`,
    );
    report(
      hit,
      `${where}: a tab can be tapped 21px above and below its centre`,
    );
  } else {
    report(true, `${where}: the tab strip uses ${rows} row(s)`);
  }
  // The two ledger buttons share a row at default size.
  // Structural selectors, so every language is measured the same way.
  const edit = await box(
    page.locator("main .grid-cols-2 > button:nth-child(1)"),
  );
  const create = await box(
    page.locator("main .grid-cols-2 > button:nth-child(2)"),
  );
  if (edit && create && size === "default") {
    reportEnglishOnly(
      sameRow(edit, create),
      `${where}: Edit and Create ledger share a row`,
      `${Math.round(edit.y)} vs ${Math.round(create.y)}`,
    );
  }
  await insideScreen(page, page.locator("main button"), where);
  // The tab row scrolls (default) or wraps (Larger text); either way the
  // row itself stays inside the screen.
  await insideScreen(page, nav, `${where} tab strip`);
  await noSidewaysScroll(page, where);
}

// F21. Backup & data > Manual: buttons in a two-column grid on a phone.
for (const [width, size] of [
  [360, "default"],
  [360, "larger"],
]) {
  const where = `your data ${width}px ${size}`;
  const page = await open(width, size, "/backup?tab=manual", 740);
  const boxes = [];
  for (const n of [1, 2, 5])
    boxes.push(await box(page.locator(`main .grid-cols-2 > :nth-child(${n})`)));
  if (boxes.every(Boolean)) {
    const rowTops = new Set(boxes.map((b) => Math.round(b.y)));
    if (size === "default") {
      reportEnglishOnly(
        rowTops.size <= 2,
        `${where}: the three data buttons use at most two rows`,
        `${rowTops.size} row(s)`,
      );
      reportEnglishOnly(
        sameRow(boxes[0], boxes[1]),
        `${where}: Export JSON and Export encrypted share a row`,
      );
    }
    if (size === "default") {
      const span = boxes[1].x + boxes[1].width - boxes[0].x;
      reportEnglishOnly(
        Math.abs(boxes[2].width - span) < 4,
        `${where}: Import JSON fills the row below the other two`,
        `${Math.round(boxes[2].width)}px under ${Math.round(span)}px`,
      );
      reportEnglishOnly(
        Math.abs(boxes[0].width - boxes[1].width) < 4,
        `${where}: the two export buttons are one width`,
        `${Math.round(boxes[0].width)}px and ${Math.round(boxes[1].width)}px`,
      );
    }
  } else {
    report(false, `${where}: the three data buttons exist`);
  }
  await insideScreen(page, page.locator("main button"), where);
  await noSidewaysScroll(page, where);
}

// F22. AI and agents: one card for the switch and the "AI is off" message.
for (const width of [360, 1280]) {
  const where = `ai ${width}px`;
  const page = await open(width, "default", "/ai-providers", 800);
  // Turn AI off the way the switch does, then read the page.
  const toggle = page.locator("#ai-features");
  if ((await toggle.getAttribute("aria-checked")) === "true")
    await toggle.click();
  await page.waitForTimeout(500);
  const off = page.locator("h2:near(#ai-features)").first();
  const together = await page.evaluate(() => {
    const sw = document.querySelector("#ai-features");
    // The off message is the one h2 beside the switch.
    const off = document
      .querySelector("#ai-features")
      ?.closest(".rounded-lg")
      ?.querySelector("h2");
    if (!sw || !off) return false;
    let el = sw.parentElement;
    while (el && el !== document.body) {
      const style = getComputedStyle(el);
      if (parseFloat(style.borderTopWidth) > 0 && el.contains(off)) return true;
      el = el.parentElement;
    }
    return false;
  });
  report(together, `${where}: the switch and "AI is off" are in the same card`);
  const swBox = await box(toggle);
  const offBox = await box(off);
  if (swBox && offBox) {
    report(
      offBox.y - (swBox.y + swBox.height) < 130,
      `${where}: the message sits right under the switch`,
      `${Math.round(offBox.y - (swBox.y + swBox.height))}px apart`,
    );
  }
  const turnOn = await box(
    page
      .locator("#ai-features")
      .locator("xpath=ancestor::div[contains(@class,'rounded-lg')][1]")
      .locator("button:not([role=switch])"),
  );
  report(
    !!turnOn && turnOn.height >= 40,
    `${where}: "Turn on AI" is still there and tappable`,
    turnOn ? `${Math.round(turnOn.height)}px` : "missing",
  );
  const bottom = offBox
    ? await page.evaluate(() => document.documentElement.scrollHeight)
    : 0;
  report(true, `${where}: page is ${bottom}px tall`);
  await noSidewaysScroll(page, where);
}

// F23. Backup: no empty card.
for (const width of [360, 768, 1280]) {
  const where = `backup ${width}px`;
  const page = await open(width, "default", "/backup", 900);
  // Language-free: the create card and the safety copies are the only two
  // h2 cards while nothing is scheduled; an "Active schedules" card would be a
  // third.
  const cards = await page.locator("main h2, h2").count();
  report(
    cards === 2,
    `${where}: no 'Active schedules' card while there are none`,
    `${cards} card heading(s)`,
  );
  // The empty line is the paragraph beside the Start button, inside the
  // create card.
  const inCreateCard = await page.evaluate(() => {
    const create = document.querySelector("#freq")?.closest(".rounded-lg");
    const start = [...(create?.querySelectorAll("button") ?? [])].pop();
    const line = start?.parentElement?.querySelector("p");
    return !!create && !!line && create.contains(line);
  });
  report(
    inCreateCard,
    `${where}: the empty line sits beside the Start button in the create card`,
  );
  if (width >= 768) {
    const freq = await box(page.locator("#freq"));
    const password = await box(page.locator("#password"));
    report(
      !!freq && !!password && sameRow(freq, password),
      `${where}: the password shares the row of the other fields`,
      freq && password
        ? `${Math.round(freq.y)} vs ${Math.round(password.y)}`
        : "",
    );
  }
  const total = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  report(true, `${where}: page is ${total}px tall`);
  await noSidewaysScroll(page, where);
}

await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nall checks passed");
