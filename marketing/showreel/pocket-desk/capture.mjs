/**
 * Photographs the app for the "Pocket and desk" film and unpacks the phone
 * and LM Studio recordings it reuses into numbered pictures.
 *
 *   pnpm dev --host 127.0.0.1 --port 5199            # in another terminal
 *   APP_URL=http://127.0.0.1:5199 node marketing/showreel/pocket-desk/capture.mjs
 *
 * The same two made-up bills are scanned by the real app at a phone's size
 * and at a laptop's, so the last scene shows the same rows on both.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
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
import { CLIPS } from "./timeline.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? "playwright");

const BASE = process.env.APP_URL ?? "http://127.0.0.1:5199";
const HERE = import.meta.dirname;
const OUT = path.join(HERE, "out");
const SHOTS = path.join(OUT, "shots");
const DEMO = path.join(HERE, "../../search-demo");
mkdirSync(SHOTS, { recursive: true });

// The phone's screen without its status bar, which the film draws.
const DEVICES = {
  phone: { width: 440, height: 902, scale: 3, mobile: true },
  laptop: { width: 1280, height: 800, scale: 2.5, mobile: false },
};

// ── Recordings → pictures ───────────────────────────────────────────────────
for (const [name, { file, from, seconds, fps }] of Object.entries(CLIPS)) {
  const dir = path.join(OUT, "clips", name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  execFileSync(process.env.FFMPEG_PATH ?? "ffmpeg", [
    ...["-v", "error", "-ss", String(from), "-t", String(seconds)],
    ...["-i", path.join(DEMO, "videos/clips", file)],
    ...["-vf", `fps=${fps}`, "-q:v", "2", path.join(dir, "%03d.jpg")],
  ]);
  console.log(`  clip ${name}`);
}

// ── The app ─────────────────────────────────────────────────────────────────
const bills = path.join(OUT, "bills");
execFileSync("python3", [path.join(DEMO, "lib/bills.py"), "--out", bills], {
  env: { ...process.env, PRETEND_NOW: FIXED_NOW.toISOString() },
});
const BILLS = ["greenleaf-grocers.png", "harbour-hardware.png"].map((file) =>
  path.join(bills, file),
);

async function shoot(page, name) {
  const problems = findAntiGoals(await page.locator("body").innerText(), "mac");
  if (problems.length) throw new Error(`${name}: ${problems.join("; ")}`);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

async function film(browser, device) {
  const { width, height, scale, mobile } = DEVICES[device];
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: "dark",
  });
  context.setDefaultTimeout(20_000);
  await context.addInitScript(seedRandom, SEED);
  await context.addInitScript(() =>
    localStorage.setItem("vite-ui-theme", "dark"),
  );
  await hideSidebar(context);
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error(device, error.message));
  await page.clock.setFixedTime(FIXED_NOW);
  try {
    await page.goto(`${BASE}/ledgers?demo=1`);
    await page
      .getByRole("button", { name: "Generate data" })
      .click({ timeout: 5_000 })
      .catch(() => {});
    await page.getByText("Home Budget").first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1500);
    await page.getByText("Home Budget").first().click();
    await page.waitForURL(/dashboard/);
    await skipMissedPayments(page, `${BASE}/transactions`);
    await page.goto(`${BASE}/transactions`);
    await page.waitForTimeout(2500);

    await shoot(page, `${device}-idle`);
    await page
      .getByRole("button", { name: "Actions", exact: true })
      .first()
      .click();
    await page.getByRole("menuitem", { name: /scan bills/i }).click();
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByRole("button", { name: "Choose bills" }).click(),
    ]);
    await chooser.setFiles(BILLS);
    await page.getByText(/Reading bill/).waitFor();
    await shoot(page, `${device}-reading`);
    const add = page.getByRole("button", { name: /^Add 2 transactions/ });
    await add.waitFor({ timeout: 40_000 });
    await page.waitForTimeout(800);
    await shoot(page, `${device}-review`);
    await add.click();
    await page.waitForTimeout(1500);
    await shoot(page, `${device}-added`);
    // Today's payments, the two bills among them.
    await page.goto(`${BASE}/transactions`);
    await page.waitForTimeout(2500);
    await page.getByRole("combobox").first().click();
    await page.keyboard.type("today ");
    await page.waitForTimeout(900);
    await page
      .getByRole("option", { name: /^Date:/ })
      .first()
      .click();
    await page.keyboard.press("Escape");
    await page.mouse.move(DEVICES[device].width * 0.7, height - 10);
    // The table and the phone's cards are both in the page; one is hidden.
    await page
      .getByText(/greenleaf grocers/i)
      .filter({ visible: true })
      .first()
      .waitFor();
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForTimeout(300);
    await shoot(page, `${device}-list`);
  } catch (error) {
    await page.screenshot({ path: path.join(SHOTS, `failed-${device}.png`) });
    throw error;
  }
  await context.close();
  console.log(`  ${device}`);
}

const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chromium" },
);
try {
  // Each has a browser profile of its own, so they run side by side.
  await Promise.all(
    Object.keys(DEVICES).map((device) => film(browser, device)),
  );
} finally {
  await browser.close();
}
console.log(`✓ ${OUT}`);
