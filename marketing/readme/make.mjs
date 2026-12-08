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
 * public/og-image.png (1200×630, the dark card) and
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
  loadChromium,
  openDemoLedger,
  seedRandom,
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
  await context.addInitScript(
    (t) => localStorage.setItem("vite-ui-theme", t),
    theme,
  );
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_NOW);
  await openDemoLedger(page, BASE);
  return { context, page };
}

// ── Hero and share card ─────────────────────────────────────────────────────

const QUERY = "groceries over 50 last month";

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
 * The share card (public/og-image.png): one picture in both themes. A slanted
 * edge splits dark from light; the dark-theme search box sits mostly on the
 * light side and the light-theme one mostly on the dark side, so each stands
 * out and both themes show.
 */
function grandCardHtml(dark, light) {
  const d = CARD.dark;
  const l = CARD.light;
  const WIDTH = 600;
  const panel = (shot, extra) => `<div class="panel" style="${extra}">
      <img src="${dataUrl(shot.file, "image/png")}" alt="" style="width:100%;display:block;border-radius:16px"></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:1200px;height:630px;overflow:hidden}
  body{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",Inter,sans-serif;
    -webkit-font-smoothing:antialiased;background:${d.page};color:${d.ink};position:relative}
  .light{position:absolute;inset:0;background:${l.page};
    clip-path:polygon(900px 0,1200px 0,1200px 630px,700px 630px)}
  .glowD{position:absolute;inset:0;background:radial-gradient(40% 60% at 14% 96%,${d.glowB},transparent 70%),
    radial-gradient(34% 50% at 40% 8%,${d.glowA},transparent 70%)}
  .glowL{position:absolute;inset:0;background:radial-gradient(34% 50% at 92% 12%,${l.glowB},transparent 70%);
    clip-path:polygon(900px 0,1200px 0,1200px 630px,700px 630px)}
  .edge{position:absolute;inset:0}
  .brand{position:absolute;left:66px;top:54px;display:flex;align-items:center;gap:18px;
    font-size:31px;font-weight:800;letter-spacing:-0.01em}
  .brand img{width:52px;height:52px}
  .accent{background:${d.accent};-webkit-background-clip:text;background-clip:text;color:transparent}
  h1{position:absolute;left:64px;top:140px;font-size:78px;line-height:1.0;font-weight:900;letter-spacing:-0.045em}
  p{position:absolute;left:66px;top:326px;width:500px;font-size:23px;line-height:1.45;color:${d.muted}}
  .chips{position:absolute;left:66px;bottom:58px;display:flex;gap:12px}
  .chips span{font-size:19px;font-weight:600;padding:9px 18px;border-radius:999px;
    background:${d.chip};border:1.5px solid ${d.chipBorder}}
  .panel{position:absolute;width:${WIDTH}px;padding:2.5px;border-radius:18px}
  .pd{left:620px;top:58px;background:${d.ring};transform:rotate(-2.5deg);
    box-shadow:0 30px 70px rgba(2,8,23,0.55),0 0 60px ${d.glowA}}
  .pl{left:566px;top:330px;background:${l.ring};transform:rotate(1.8deg);
    box-shadow:0 30px 70px rgba(2,8,23,0.45),0 0 60px ${l.glowA}}
  .url{position:absolute;right:56px;top:560px;font-size:22px;font-weight:700;padding:9px 20px;
    border-radius:999px;color:${l.ink};background:${l.chip};border:1.5px solid ${l.chipBorder}}
  </style></head><body>
  <div class="glowD"></div>
  <div class="light"></div><div class="glowL"></div>
  <svg class="edge" width="1200" height="630" viewBox="0 0 1200 630"><defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5eead4"/><stop offset="0.55" stop-color="#93c5fd"/>
      <stop offset="1" stop-color="#d97706"/></linearGradient></defs>
    <line x1="900" y1="0" x2="700" y2="630" stroke="url(#g)" stroke-width="4"/></svg>
  <div class="brand"><img src="${dataUrl(path.join(REPO, d.logo), "image/svg+xml")}" alt="">
    <span>Vaulted <span class="accent">Money</span></span></div>
  <h1>Secure, private<br><span class="accent">money tracker</span></h1>
  <p>${TAGLINE_SUPPORT}</p>
  <div class="chips"><span>No account</span><span>Works offline</span><span>Open source</span></div>
  ${panel(dark, "").replace('class="panel"', 'class="panel pd"')}
  ${panel(light, "").replace('class="panel"', 'class="panel pl"')}
  <div class="url">vaulted.money</div>
  </body></html>`;
}

async function renderGrandCard(browser, dark, light, file, scale) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  await page.setContent(grandCardHtml(dark, light));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: file });
  await context.close();
  console.log(`✓ ${path.relative(REPO, file)}`);
}

async function makeHero(browser) {
  const shots = {};
  for (const theme of ["light", "dark"]) {
    shots[theme] = await captureSearch(browser, theme);
    await renderCard(
      browser,
      theme,
      shots[theme],
      path.join(REPO, `documentation/readme/hero-${theme}.png`),
      2,
    );
  }
  await renderGrandCard(
    browser,
    shots.dark,
    shots.light,
    path.join(REPO, "public/og-image.png"),
    1,
  );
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
  if (!only || only === "gif") await makeGif(browser);
} finally {
  await browser.close();
}
