#!/usr/bin/env node
/**
 * Makes the README's hero images, the share card and the add-transaction
 * GIF from the real app, so they follow the UI when it changes.
 *
 *   pnpm dev --host 127.0.0.1 --port 8081       (the app, in another terminal)
 *   node marketing/readme/make.mjs              (APP_URL=… for another server)
 *   node marketing/readme/make.mjs --only hero  (or --only gif)
 *
 * Writes documentation/readme/hero-light.png and hero-dark.png (2400×1260),
 * public/og-image.png (2400×1260, the share card) and
 * documentation/readme/add-transaction-flow.gif. Needs ffmpeg.
 *
 * Every picture of the app is the app: the demo data, the clock and random
 * numbers are pinned as in the store screenshots (../shared/capture.mjs), the
 * search is typed into the real search box and the transaction is added
 * through the real dialog. The card around it (words, badges, frame) is drawn
 * here.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  FIXED_NOW,
  SEED,
  hideSidebar,
  loadChromium,
  openDemoLedger,
  seedRandom,
  skipMissedPayments,
} from "../shared/capture.mjs";
import { requireTools } from "../shared/tools.mjs";

const REPO = path.resolve(import.meta.dirname, "../..");
const OUT = path.join(import.meta.dirname, "out");
const BASE = process.env.APP_URL ?? "http://127.0.0.1:8081";
const only = (() => {
  const i = process.argv.indexOf("--only");
  return i > -1 ? process.argv[i + 1] : null;
})();

requireTools(["ffmpeg"]);
mkdirSync(OUT, { recursive: true });

const dataUrl = (file, type) =>
  `data:${type};base64,${readFileSync(file).toString("base64")}`;

/** A page with the demo ledger open, in `theme`, at `viewport`. */
async function openApp(browser, { theme, viewport, scale, mobile = false }) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: theme,
  });
  await context.addInitScript(seedRandom, SEED);
  await hideSidebar(context);
  await context.addInitScript(
    (t) => localStorage.setItem("vite-ui-theme", t),
    theme,
  );
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_NOW);
  await openDemoLedger(page, BASE);
  await skipMissedPayments(page, `${BASE}/transactions`);
  return { context, page };
}

// ── Hero and share card ─────────────────────────────────────────────────────

const QUERY = "groceries over 50 last month";
/** The share card's phone: two filters that fit in one row of chips. */
const SHARE_QUERY = "groceries over 50";

/** The tagline and its supporting line, as on the homepage (HomePage.tsx). */
const TAGLINE_SUPPORT =
  "Private, local-first money tracking. No account. Open source. Plain-English search needs no AI or cloud.";

/** The search box understanding a sentence: a 2× picture of that part only. */
async function captureSearch(browser, theme) {
  const { context, page } = await openApp(browser, {
    theme,
    viewport: { width: 900, height: 900 },
    scale: 3,
  });
  await page.goto(`${BASE}/transactions`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1200);
  const box = page.getByRole("combobox").first();
  await box.click();
  await page.keyboard.type(`${QUERY} `, { delay: 20 });
  await page.waitForTimeout(1200);
  // From the filter box down to the end of the suggestions.
  const area = await page.evaluate(() => {
    const input = document.querySelector("[cmdk-input], [role=combobox]");
    const items = [...document.querySelectorAll("[cmdk-item], [role=option]")];
    const a = input.getBoundingClientRect();
    const boxes = items.map((i) => i.getBoundingClientRect());
    const bottom = Math.max(...boxes.map((b) => b.bottom));
    // As wide as the chips (the box itself runs on to the window's edge).
    const right = Math.max(...boxes.map((b) => b.right)) + 28;
    const top = Math.max(0, a.top - 16);
    const left = Math.max(0, a.left - 12);
    const clip = {
      x: left,
      y: top,
      width: Math.min(window.innerWidth, right) - left,
      height: Math.min(window.innerHeight, bottom + 6) - top,
    };
    // "Understood as" and its chips, as fractions of the clip: shown again,
    // enlarged, in front of the panel.
    const label = [
      ...document.querySelectorAll("[cmdk-group-heading], div, span"),
    ]
      .filter((e) => e.textContent.trim().startsWith("Understood as"))
      .sort((x, y) => x.textContent.length - y.textContent.length)[0];
    const chips = boxes
      .filter((b) => b.top >= label.getBoundingClientRect().bottom - 2)
      .slice(0, 4);
    const l = label.getBoundingClientRect();
    const lens = {
      x:
        (Math.min(l.left, ...chips.map((b) => b.left)) - 10 - clip.x) /
        clip.width,
      y: (l.top - 10 - clip.y) / clip.height,
      w:
        (Math.max(...chips.map((b) => b.right)) +
          14 -
          Math.min(l.left, ...chips.map((b) => b.left))) /
        clip.width,
      h:
        (Math.max(...chips.map((b) => b.bottom)) + 12 - l.top + 10) /
        clip.height,
    };
    return { clip, lens };
  });
  const file = path.join(OUT, `search-${theme}.png`);
  await page.screenshot({ path: file, clip: area.clip });
  await context.close();
  return { file, lens: area.lens, aspect: area.clip.height / area.clip.width };
}

const CARD = {
  light: {
    page: "linear-gradient(135deg, #ffffff 0%, #f1f5f9 55%, #fdf1e4 100%)",
    ink: "#0b1220",
    muted: "#475569",
    accent:
      "linear-gradient(90deg, #0f766e 0%, #4d7c0f 55%, #b45309 85%, #d97706 100%)",
    ring: "linear-gradient(120deg, #0f766e, #4d7c0f 50%, #b7791f)",
    chip: "rgba(255,255,255,0.75)",
    chipBorder: "rgba(15,118,110,0.45)",
    glowA: "rgba(20,184,166,0.20)",
    glowB: "rgba(245,158,11,0.18)",
    shadow: "0 40px 90px rgba(15,23,42,0.28)",
    logo: "src/assets/logo-mark-light.svg",
  },
  dark: {
    page: "linear-gradient(135deg, #0b1220 0%, #0c1a2c 55%, #10263a 100%)",
    ink: "#f8fafc",
    muted: "#a9c4d6",
    accent: "linear-gradient(90deg, #5eead4 0%, #67e8f9 60%, #93c5fd 100%)",
    ring: "linear-gradient(120deg, #5eead4, #38bdf8 55%, #93c5fd)",
    chip: "rgba(255,255,255,0.06)",
    chipBorder: "rgba(94,234,212,0.45)",
    glowA: "rgba(94,234,212,0.20)",
    glowB: "rgba(56,189,248,0.16)",
    shadow: "0 40px 90px rgba(0,0,0,0.55)",
    logo: "src/assets/logo-mark-dark.svg",
  },
};

/** The card, drawn at 1200×630 CSS px (rendered at 2× or 1×). */
function cardHtml(theme, shot) {
  const c = CARD[theme];
  const src = dataUrl(shot.file, "image/png");
  const lens = shot.lens;
  // The lens is LENS_W px wide; the picture inside is scaled to match.
  const LENS_W = 690;
  const full = LENS_W / lens.w;
  const fullHeight = full * shot.aspect;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:1200px;height:630px;overflow:hidden}
  body{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",Inter,sans-serif;
    -webkit-font-smoothing:antialiased;background:${c.page};color:${c.ink};position:relative}
  .glow{position:absolute;inset:0;background:
    radial-gradient(42% 60% at 78% 30%,${c.glowA},transparent 70%),
    radial-gradient(40% 55% at 12% 95%,${c.glowB},transparent 70%)}
  .frame{position:absolute;inset:14px;border-radius:30px;padding:2.5px;background:${c.ring};
    -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
    -webkit-mask-composite:xor;mask-composite:exclude}
  .brand{position:absolute;left:66px;top:56px;display:flex;align-items:center;gap:18px;
    font-size:31px;font-weight:800;letter-spacing:-0.01em}
  .brand img{width:52px;height:52px}
  .accent{background:${c.accent};-webkit-background-clip:text;background-clip:text;color:transparent}
  h1{position:absolute;left:64px;top:150px;font-size:62px;line-height:1.02;font-weight:900;letter-spacing:-0.045em}
  p{position:absolute;left:66px;top:315px;width:470px;font-size:23px;line-height:1.45;color:${c.muted}}
  .chips{position:absolute;left:66px;bottom:62px;display:flex;gap:12px}
  .chips span{font-size:19px;font-weight:600;padding:9px 18px;border-radius:999px;
    background:${c.chip};border:1.5px solid ${c.chipBorder}}
  .stage{position:absolute;left:590px;top:116px;width:570px;perspective:1600px}
  .shot{transform:rotateY(-14deg) rotateZ(-1.5deg);transform-origin:left center;
    border-radius:18px;padding:2.5px;background:${c.ring};box-shadow:${c.shadow}}
  .shot img{display:block;width:100%;border-radius:16px}
  .stage .shot{filter:saturate(0.9) brightness(${theme === "dark" ? 0.8 : 0.97})}
  .lens{position:absolute;right:46px;top:404px;padding:2.5px;border-radius:16px;background:${c.ring};
    box-shadow:${c.shadow},0 0 50px ${c.glowA};transform:rotate(-1.5deg)}
  .lens-in{position:relative;overflow:hidden;border-radius:14px;background:${theme === "dark" ? "#020817" : "#fff"}}
  .lens-in img{position:absolute;max-width:none;display:block}
  .url{position:absolute;right:62px;bottom:52px;font-size:22px;font-weight:700;padding:9px 20px;
    border-radius:999px;background:${c.chip};border:1.5px solid ${c.chipBorder};backdrop-filter:blur(8px)}
  </style></head><body>
  <div class="glow"></div>
  <div class="brand"><img src="${dataUrl(path.join(REPO, c.logo), "image/svg+xml")}" alt="">
    <span>Vaulted <span class="accent">Money</span></span></div>
  <h1>Secure, private<br><span class="accent">money tracker</span></h1>
  <p>${TAGLINE_SUPPORT}</p>
  <div class="chips"><span>No account</span><span>Works offline</span><span>Open source</span></div>
  <div class="stage"><div class="shot"><img src="${src}" alt=""></div></div>
  <div class="lens"><div class="lens-in" style="width:${LENS_W}px;height:${lens.h * fullHeight}px">
    <img src="${src}" alt="" style="width:${full}px;left:${-lens.x * full}px;top:${-lens.y * fullHeight}px"></div></div>
  <div class="url">vaulted.money</div>
  <div class="frame"></div>
  </body></html>`;
}

async function renderCard(browser, theme, shot, file, scale) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  await page.setContent(cardHtml(theme, shot));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: file });
  await context.close();
  console.log(`✓ ${path.relative(REPO, file)}`);
}

/**
 * Two real screens for the share card: a wide dark screen (the Money flow
 * diagram, the busiest picture the app draws) and a light phone showing the
 * plain-English search after "Apply all". Returns two PNG paths.
 */
async function captureShareScreens(browser) {
  // The wide screen: the Overview with its stacked spending bars, menu and
  // branding included, a tooltip open on one bar.
  const wide = await browser.newContext({
    viewport: { width: 1360, height: 850 },
    // Captured at about the size it is shown (1456px wide at 2x) so the
    // tilt does not have to shrink it much; a big downscale looks jagged.
    deviceScaleFactor: 1.07,
    colorScheme: "light",
  });
  await wide.addInitScript(seedRandom, SEED);
  await hideSidebar(wide);
  await wide.addInitScript(
    (t) => localStorage.setItem("vite-ui-theme", t),
    "light",
  );
  const desk = await wide.newPage();
  await desk.clock.setFixedTime(FIXED_NOW);
  await openDemoLedger(desk, BASE);
  await desk.goto(`${BASE}/dashboard`);
  await desk.waitForLoadState("networkidle");
  await desk.waitForTimeout(2500);
  // The app may start on the four busiest accounts; count them all, as the
  // store pictures do, so both show the same totals.
  const chips = desk.getByRole("button", { name: /^Remove filter: Account:/ });
  while (await chips.count()) {
    await chips.first().click();
    await desk.waitForTimeout(150);
  }
  await desk.waitForTimeout(1200);
  await desk.evaluate(() => window.scrollBy(0, 560));
  await desk.waitForTimeout(1200);
  await desk.mouse.move(763, 540);
  await desk.waitForTimeout(800);
  const deskFile = path.join(OUT, "share-desktop.png");
  await desk.screenshot({ path: deskFile });
  await wide.close();

  // The phone.
  const { context, page } = await openApp(browser, {
    theme: "dark",
    viewport: { width: 390, height: 844 },
    scale: 1,
    mobile: true,
  });
  await page.goto(`${BASE}/transactions`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  // Clear the default month so the sentence's own filters are all that show.
  await page
    .getByRole("button", { name: /^Filters/ })
    .first()
    .click();
  await page.getByRole("button", { name: /^Remove filter: Date:/ }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await page.waitForTimeout(800);
  await page.getByRole("combobox").first().click();
  await page.keyboard.type(`${SHARE_QUERY} `, { delay: 20 });
  await page.waitForTimeout(1200);
  await page.getByText(/Apply all \d/).click();
  await page.waitForTimeout(600);
  const done = page.getByRole("button", { name: "Done" });
  if (await done.count()) await done.click();
  await page.waitForTimeout(1000);
  const phoneFile = path.join(OUT, "share-phone.png");
  await page.screenshot({ path: phoneFile });
  await context.close();
  return { deskFile, phoneFile };
}

/**
 * The share card (public/og-image.png): the headline on the left, a wide dark
 * screen running off the right edge, and a light phone in front of it. Two
 * themes, one accent, nothing else.
 */
function shareCardHtml({ deskFile, phoneFile }) {
  const d = CARD.dark;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:1200px;height:630px;overflow:hidden}
  body{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",Inter,sans-serif;
    -webkit-font-smoothing:antialiased;background:#070d18;color:${d.ink};position:relative}
  .glow{position:absolute;inset:0;background:
    radial-gradient(50% 70% at 78% 40%,rgba(94,234,212,0.13),transparent 70%)}
  .brand{position:absolute;left:64px;top:52px;display:flex;align-items:center;gap:16px;
    font-size:28px;font-weight:800;letter-spacing:-0.01em}
  .brand img{width:46px;height:46px}
  .accent{background:${d.accent};-webkit-background-clip:text;background-clip:text;color:transparent}
  h1{position:absolute;left:62px;top:128px;font-size:46px;line-height:1.04;font-weight:900;letter-spacing:-0.045em}
  ul{position:absolute;left:64px;top:236px;list-style:none;font-size:21px;line-height:1.45;font-weight:500;color:${d.muted}}
  li{display:flex;gap:12px;white-space:nowrap}
  li span{width:26px;text-align:center}
  li.devices{white-space:normal;align-items:flex-start}
  li small{display:block;font-size:16px;line-height:1.45;font-weight:500;color:${d.muted};opacity:1}
  .url{position:absolute;left:64px;bottom:52px;font-size:22px;font-weight:700;color:${d.ink}}
  .screen{position:absolute;left:440px;top:72px;width:728px;height:455px;transform-origin:left center;transform:perspective(2200px) rotateY(-9deg) rotateX(1.5deg);border-radius:16px;
    overflow:hidden;border-radius:16px 0 0 16px;border:1.5px solid rgba(148,197,255,0.28);border-right:0;
    box-shadow:0 40px 90px rgba(0,0,0,0.6),0 0 80px rgba(94,234,212,0.10)}
  .screen img{display:block;width:100%;height:100%;object-fit:cover}
  .phone{position:absolute;left:408px;top:330px;width:200px;transform-origin:left center;transform:perspective(1400px) rotateY(-9deg);padding:7px;border-radius:40px;
    background:#0f172a;border:1.5px solid rgba(255,255,255,0.22);
    box-shadow:0 36px 80px rgba(0,0,0,0.65)}
  .phone img{display:block;width:100%;border-radius:33px}
  </style></head><body>
  <div class="glow"></div>
  <div class="brand"><img src="${dataUrl(path.join(REPO, d.logo), "image/svg+xml")}" alt="">
    <span>Vaulted <span class="accent">Money</span></span></div>
  <h1>Secure, private<br><span class="accent">money tracker</span></h1>
  <ul>
    <li><span>🔍</span>Natural language search</li>
    <li><span>🔒</span>Own your data</li>
    <li><span>📴</span>Works offline</li>
    <li><span>🌐</span>Open source</li>
    <li class="devices"><span>📱</span><div>Device support
      <small>Android · iPad · iPhone · Linux<br>MacBook · Web · Windows</small></div></li>
  </ul>
  <div class="url">vaulted.money</div>
  <div class="screen"><img src="${dataUrl(deskFile, "image/png")}" alt=""></div>
  <div class="phone"><img src="${dataUrl(phoneFile, "image/png")}" alt=""></div>
  </body></html>`;
}

async function makeShareCard(browser) {
  const screens = await captureShareScreens(browser);
  const context = await browser.newContext({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.setContent(shareCardHtml(screens));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(REPO, "public/og-image.png") });
  await context.close();
  console.log("✓ public/og-image.png");
}

async function makeHero(browser) {
  for (const theme of ["light", "dark"]) {
    const shot = await captureSearch(browser, theme);
    await renderCard(
      browser,
      theme,
      shot,
      path.join(REPO, `documentation/readme/hero-${theme}.png`),
      2,
    );
  }
}

// ── Add-transaction GIF ─────────────────────────────────────────────────────

/**
 * Photographs adding one expense: Transactions, the add dialog filled in
 * field by field, then the new row in the list. Desktop in the light theme.
 */
async function makeGif(browser) {
  const frames = path.join(OUT, "gif-frames");
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const { context, page } = await openApp(browser, {
    theme: "light",
    viewport: { width: 1280, height: 760 },
    scale: 1,
  });
  let n = 0;
  // Each step is held for `hold` frames (the GIF plays at 10 fps).
  const snap = async (hold) => {
    const file = path.join(frames, `${String(n).padStart(4, "0")}.png`);
    await page.screenshot({ path: file });
    for (let i = 1; i < hold; i++)
      writeFileSync(
        path.join(frames, `${String(n + i).padStart(4, "0")}.png`),
        readFileSync(file),
      );
    n += hold;
  };
  await page.goto(`${BASE}/transactions`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  await snap(14);
  await page
    .getByRole("button", { name: /add transaction/i })
    .first()
    .click();
  await page.waitForTimeout(900);
  await snap(10);
  const dialog = page.getByRole("dialog");
  const fill = async (placeholder, text) => {
    const field = dialog.getByPlaceholder(placeholder).first();
    await field.click();
    for (const ch of text) {
      await page.keyboard.type(ch);
      await snap(1);
    }
    await page.waitForTimeout(400);
  };
  // Pick from a combobox: type, then take the existing entry (not "Create").
  const pick = async (placeholder, text, entry) => {
    await fill(placeholder, text);
    await page.getByRole("option", { name: entry }).first().click();
    await page.waitForTimeout(400);
    await snap(5);
  };
  // A payee the ledger knows: its usual category fills itself in.
  await pick("Search accounts...", "Joint", /^Joint Checking/);
  await pick("Search...", "Farmers", /^Farmers Market/);
  await page.waitForTimeout(600);
  await snap(8);
  await dialog.getByPlaceholder("0.00").first().click();
  for (const ch of "24.60") {
    await page.keyboard.type(ch);
    await snap(1);
  }
  await dialog.getByLabel("Remarks").click();
  for (const ch of "Weekend veg box") {
    await page.keyboard.type(ch);
    await snap(1);
  }
  await snap(10);
  await dialog.getByRole("button", { name: "Add transaction" }).click();
  await page.waitForTimeout(1500);
  await snap(12);
  // The message's own button brings the new row up.
  await page.getByRole("button", { name: "Show", exact: true }).click();
  await page.waitForTimeout(1500);
  await snap(26);
  await context.close();

  const gif = path.join(REPO, "documentation/readme/add-transaction-flow.gif");
  const palette = path.join(OUT, "palette.png");
  const scale = "scale=1100:-1:flags=lanczos";
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-framerate",
    "10",
    "-i",
    path.join(frames, "%04d.png"),
    "-vf",
    `${scale},palettegen=max_colors=160:stats_mode=diff`,
    palette,
  ]);
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-framerate",
    "10",
    "-i",
    path.join(frames, "%04d.png"),
    "-i",
    palette,
    "-lavfi",
    `${scale}[x];[x][1:v]paletteuse=dither=sierra2_4a:diff_mode=rectangle`,
    "-loop",
    "0",
    gif,
  ]);
  console.log(`✓ ${path.relative(REPO, gif)}`);
}

const browser = await loadChromium();
try {
  if (!only || only === "hero") await makeHero(browser);
  if (!only || only === "share") await makeShareCard(browser);
  if (!only || only === "gif") await makeGif(browser);
} finally {
  await browser.close();
}
