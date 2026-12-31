/**
 * Captures the real app for the Vaulted Money film: one feature per device.
 *
 * Every picture of the app in the film comes from here: the running app with
 * its demo data, at each device's own screen size, driven like a person would
 * (the search is typed one key at a time and photographed after each key).
 * The clock and Math.random are pinned (FIXED_NOW, SEED from
 * marketing/shared/capture.mjs), so every figure agrees across devices.
 *
 *   pnpm dev                                         # in another terminal
 *   node marketing/showreel/vault/capture.mjs        # → vault/out/shots/
 *
 * PLAYWRIGHT_MODULE points at a Playwright install if it is not resolvable.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import {
  FIXED_NOW,
  SEED,
  hideSidebar,
  seedRandom,
  skipMissedPayments,
} from "../../shared/capture.mjs";
import { findAntiGoals } from "../../shared/antiGoals.mjs";
import { DEVICES } from "./capture.devices.mjs";
import { CUT, FEATURES } from "./timeline.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? "playwright");

const BASE = process.env.APP_URL ?? "http://127.0.0.1:8081";
const OUT = path.join(import.meta.dirname, "out/shots", CUT);
const deviceOf = Object.fromEntries(FEATURES.map((f) => [f.id, f.device]));
mkdirSync(OUT, { recursive: true });

const QUERY = "groceries over 20 last month";

const notes = { query: QUERY };

/** The box of a locator's first match, as fractions of the viewport. */
const boxOf = async (page, locator) => {
  const b = await locator
    .first()
    .boundingBox()
    .catch(() => null);
  if (!b) return null;
  const { width, height } = page.viewportSize();
  return {
    x: b.x / width,
    y: b.y / height,
    w: b.width / width,
    h: b.height / height,
  };
};

async function shoot(page, name, { check = true } = {}) {
  if (check) {
    const problems = findAntiGoals(
      await page.locator("body").innerText(),
      "mac",
    );
    if (problems.length) throw new Error(`${name}: ${problems.join("; ")}`);
  }
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
}

async function open(browser, device) {
  const spec = DEVICES[device];
  const context = await browser.newContext({
    viewport: { width: spec.width, height: spec.height },
    deviceScaleFactor: spec.scale,
    isMobile: spec.mobile,
    hasTouch: spec.mobile,
  });
  context.setDefaultTimeout(15_000);
  // The laptop and the Windows window stand for the desktop app, whose AI page
  // offers agent access (off, as it starts) instead of "needs the desktop app".
  if (device === "desktop" || device === "windows")
    await context.addInitScript(() => {
      if (!localStorage.getItem("film-desktop")) return;
      const off = {
        enabled: false,
        running: false,
        port: 47821,
        token: "demo",
        error: null,
      };
      window.electron = {
        getApiConfig: async () => off,
        setApiConfig: async () => off,
        getConnectInfo: async () => ({ serverPath: "mcp/server.mjs" }),
        detectClaude: async () => null,
        detectCodex: async () => null,
        onApiRequest: () => () => {},
        sendApiResponse: () => {},
      };
    });
  await context.addInitScript(seedRandom, SEED);
  await hideSidebar(context);
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_NOW);
  await page.goto(`${BASE}/ledgers?demo=1`);
  // The confirmation only appears when ledgers already exist.
  await page
    .getByRole("button", { name: "Generate data" })
    .click({ timeout: 5_000 })
    .catch(() => {});
  await page.getByText("Home Budget").first().waitFor({ timeout: 60_000 });
  for (let attempt = 1; ; attempt++) {
    await page.getByText("Home Budget").first().click();
    try {
      await page.waitForURL(/dashboard/, { timeout: 15_000 });
      break;
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
  await skipMissedPayments(page, `${BASE}/transactions`);
  await page.evaluate(
    (t) => localStorage.setItem("vite-ui-theme", t),
    spec.theme,
  );
  await page.emulateMedia({ colorScheme: spec.theme });
  return { context, page };
}

const go = async (page, route) => {
  await page.goto(`${BASE}${route}`);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(1800);
};

/** Scrolls so `locator` sits `offset` px below the top of the screen. */
const bringTo = async (page, locator, offset) => {
  await locator.first().scrollIntoViewIfNeeded();
  const box = await locator.first().boundingBox();
  await page.mouse.wheel(0, box.y - offset);
  await page.waitForTimeout(1200);
};

/** Applies a search off camera (the film shows typing once). */
async function applySearch(page, text, pick) {
  await page.getByRole("combobox").first().click();
  await page.keyboard.type(`${text} `);
  await page.waitForTimeout(900);
  await page.getByRole("option", { name: pick }).first().click();
  await page.waitForTimeout(400);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1200);
}
/** The pointer rests where it opens nothing. */
const park = async (page) => {
  const { width, height } = page.viewportSize();
  await page.mouse.move(width * 0.7, height - 10);
  await page.waitForTimeout(400);
};

const scenes = {
  // Plain-English search, typed key by key.
  ask: async (page) => {
    await go(page, "/transactions");
    await shoot(page, "ask-list");
    // The rows the opening's loose amounts fly to.
    notes.rows = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll("main *")) {
        if (el.children.length) continue;
        const text = el.textContent.trim();
        if (!/^-?[€$£]?-?[\d,]+\.\d\d$/.test(text.replace(/^US/, ""))) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || r.top < 150 || r.bottom > innerHeight - 80) continue;
        out.push({
          text,
          x: r.left / innerWidth,
          y: r.top / innerHeight,
          h: r.height / innerHeight,
        });
      }
      return out;
    });
    await page.getByRole("combobox").first().click();
    await page.waitForTimeout(400);
    await shoot(page, "ask-search-00", { check: false });
    for (let i = 0; i < QUERY.length; i++) {
      await page.keyboard.type(QUERY[i]);
      await page.waitForTimeout(90);
      await shoot(page, `ask-search-${String(i + 1).padStart(2, "0")}`, {
        check: false,
      });
    }
    await page.keyboard.type(" ");
    await page.waitForTimeout(900);
    // On a phone "Apply all" can start below the edge of the list.
    const all = page.getByText(/^Apply all/).first();
    await all.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await shoot(page, "ask-understood", { check: false });
    notes.ask = {
      input: await boxOf(page, page.getByRole("combobox")),
      chips: await boxOf(page, all),
    };
    await all.click();
    await page.waitForTimeout(500);
    await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(1200);
    await shoot(page, "ask-result", { check: false });
  },
  // What is scheduled, then the balance each payment will leave.
  bills: async (page) => {
    await go(page, "/scheduled");
    for (const category of ["entertainment", "utilities"])
      await applySearch(
        page,
        category,
        new RegExp(`^Category: ${category}`, "i"),
      );
    await park(page);
    await shoot(page, "bills");
    await go(page, "/transactions");
    await applySearch(page, "next month", /^Date:/);
    const balance = page.getByRole("button", { name: "Show balance" }).first();
    if (await balance.isVisible()) await balance.click();
    else {
      // On a phone it is in the Actions menu.
      await page.getByRole("button", { name: "Actions" }).first().click();
      await page.getByRole("menuitem", { name: /show balance/i }).click();
    }
    await page.waitForTimeout(900);
    // The button sits under the list: go back to the first row.
    await page.evaluate(() => {
      for (const el of document.querySelectorAll("*"))
        if (el.scrollTop) el.scrollTop = 0;
    });
    await park(page);
    await shoot(page, "bills-ahead");
  },
  // This month's spending insights.
  month: async (page) => {
    await go(page, "/insights");
    await shoot(page, "month");
    notes.month = {
      budgets: await boxOf(page, page.getByText("Budget analysis")),
      payees: await boxOf(page, page.getByText("Top payee spending")),
    };
  },
  // The money-flow chart.
  flow: async (page, name = "flow", offset = 190) => {
    await go(page, "/reports/advanced");
    await applySearch(page, "this year", /^Date:/);
    await bringTo(page, page.getByText("Money flow"), 60);
    await page.mouse.wheel(0, offset);
    await page.waitForTimeout(1000);
    await shoot(page, name);
  },
  // The month as a line, as bars and as a ring.
  charts: async (page) => {
    await go(page, "/analytics");
    for (const [label, name] of [
      ["Line chart", "charts-line"],
      ["Bar chart", "charts-bar"],
      ["Pie chart", "charts-pie"],
    ]) {
      await page
        .getByRole("button", { name: label, exact: true })
        .first()
        .click();
      await page.waitForTimeout(1500);
      await park(page);
      await shoot(page, name);
    }
  },
  // AI is off until it is switched on: both sides of the switch.
  ai: async (page) => {
    if (["desktop", "windows"].includes(deviceOf.ai)) {
      await page.evaluate(() => localStorage.setItem("film-desktop", "1"));
      await go(page, "/#/ai-providers");
    } else await go(page, "/ai-providers");
    await park(page);
    await shoot(page, "ai-off");
    await page.getByRole("button", { name: "Turn on AI" }).click();
    await page.waitForTimeout(1500);
    await park(page);
    await shoot(page, "ai-on");
  },
};

const only = process.argv[2]?.split(",");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
try {
  // Each scene has a browser profile of its own, so they run side by side.
  const jobs = Object.entries(scenes).map(([id, scene]) => [
    id,
    deviceOf[id],
    (page) => scene(page),
  ]);
  if (deviceOf.flow === "duo")
    jobs.push([
      "flow",
      "duoFolded",
      (page) => scenes.flow(page, "flow-folded", 150),
    ]);
  const queue = jobs.filter(([id]) => !only || only.includes(id));
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const [id, device, run] = job;
        const { context, page } = await open(browser, device);
        try {
          await run(page);
        } catch (error) {
          await page.screenshot({ path: path.join(OUT, `failed-${id}.png`) });
          throw error;
        }
        await context.close();
        console.log(`  ${id} on ${device}`);
      }
    }),
  );
} finally {
  await browser.close();
}
const notesFile = path.join(OUT, "notes.json");
const earlier =
  only && existsSync(notesFile) ? JSON.parse(readFileSync(notesFile)) : {};
writeFileSync(notesFile, JSON.stringify({ ...earlier, ...notes }, null, 1));
console.log(`✓ captures in ${OUT}`);
