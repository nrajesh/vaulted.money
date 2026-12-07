#!/usr/bin/env node
/**
 * Captures the real app for the showreel.
 *
 * Starts the Vite dev server, opens the app in headless Chromium with a fresh
 * profile, generates the app's own demo data, walks through real flows
 * (CSV import, AI provider setup, "Categorize missing") and screenshots each
 * screen in dark and light themes, on desktop and mobile. Everything lands in
 * out/screens/ with a manifest.json of element positions, so the film can
 * point at real buttons.
 *
 * Math.random is seeded before the app loads, so the demo data (and therefore
 * every number on screen) is the same on every run.
 *
 *   pnpm install                                   # the app's dependencies
 *   node marketing/showreel/capture.mjs            # → out/screens/
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { freePort, launchChrome, wait } from "./lib/chrome.mjs";

// The stand-in AI provider the demo videos use: no key, no network, the
// same answers every run (marketing/search-demo/lib/standin-ai.cjs).
const { startStandIn } = createRequire(import.meta.url)(
  "../search-demo/lib/standin-ai.cjs",
);
let standIn = null;

const ROOT = dirname(fileURLToPath(import.meta.url));
const REPO = join(ROOT, "..", "..");
const OUT = join(ROOT, "out", "screens");
const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 2 };
const TABLET = { width: 1180, height: 820, deviceScaleFactor: 2, mobile: true };
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 3, mobile: true };
/** Tall enough for the analytics chart card and the breakdown below it. */
const TALL_DESKTOP = { ...DESKTOP, height: 1320 };

/**
 * A bank export as a user might download it. Payees are taken from the
 * ledger's own history, so "Categorize missing" can match every row locally
 * (the same path a real user with history takes; no AI call is needed).
 */
function bankExport(payees, date) {
  const lines = payees.map(
    ({ vendor, amount }) =>
      `${date},Joint Checking,${vendor},${amount.toFixed(2)},EUR,Card payment`,
  );
  return (
    ["Date,Account,Payee,Amount,Currency,Notes", ...lines].join("\n") + "\n"
  );
}

/** Seeded Math.random and ids, and a fixed today, injected before any app script runs. */
const SEED_SCRIPT = `(() => {
  let state = 20260927;
  Math.random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  // Record ids come from crypto.randomUUID; draw them from the same seed.
  const hex = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  crypto.randomUUID = () => hex(8) + "-" + hex(4) + "-4" + hex(3) + "-a" + hex(3) + "-" + hex(12);
  // Demo data is dated back from "today": fix today (as the store
  // screenshots do), so every run makes the same ledgers.
  const RealDate = Date;
  const shift = new RealDate("2026-11-20T10:00:00").getTime() - RealDate.now();
  class FixedDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(RealDate.now() + shift);
      else super(...args);
    }
    static now() {
      return RealDate.now() + shift;
    }
  }
  window.Date = FixedDate;
})();`;

/** Keeps screenshots free of transient toasts unless a shot wants one. */
const HIDE_TOASTS_CSS = `
html[data-hide-toasts] [role="region"][aria-label^="Notifications"],
html[data-hide-toasts] [data-sonner-toaster] { display: none !important; }
/* The seeded ids repeat after each page load, so the app's safety copy can
   clash with an earlier one and warn; that is the capture, not the app. */
[data-sonner-toast][data-type="warning"] { display: none !important; }
* { caret-color: transparent !important; }`;

async function startVite() {
  const port = await freePort();
  const vite = spawn(
    join(REPO, "node_modules", ".bin", "vite"),
    // --bypass-lock: Vite 8 refuses a second dev server for the same project,
    // and this one runs on its own port beside any server already open.
    ["--port", String(port), "--strictPort", "--host", "127.0.0.1", "--bypass-lock"],
    { cwd: REPO, stdio: ["ignore", "pipe", "pipe"] },
  );
  vite.stdout.resume();
  vite.stderr.resume();
  const url = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 150; attempt++) {
    try {
      if ((await fetch(url)).ok) return { url, stop: () => vite.kill() };
    } catch {
      // Still starting.
    }
    await wait(200);
  }
  vite.kill();
  throw new Error("Vite did not start. Did you run `pnpm install`?");
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const csvPath = join(OUT, "bank-export.csv");

  const vite = await startVite();
  const profile = mkdtempSync(join(tmpdir(), "vaulted-capture-"));
  const browser = await launchChrome({ ...DESKTOP, userDataDir: profile });
  const { session } = browser;
  const manifest = {
    desktop: DESKTOP,
    tablet: TABLET,
    mobile: MOBILE,
    screens: {},
  };

  await session.send("Page.addScriptToEvaluateOnNewDocument", {
    source: SEED_SCRIPT,
  });
  await session.send("DOM.enable");

  // ── Helpers ──────────────────────────────────────────────────────────────
  const evaluate = (expression) => session.evaluate(expression);

  async function viewport({
    width,
    height,
    deviceScaleFactor,
    mobile = false,
  }) {
    await session.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor,
      mobile,
    });
    await session.send("Emulation.setTouchEmulationEnabled", {
      enabled: mobile,
    });
  }

  async function settle(milliseconds = 1600) {
    // Park the pointer away from the hover-to-expand sidebar.
    await session.send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 1200,
      y: 760,
    });
    await wait(milliseconds);
  }

  async function goto(path, milliseconds) {
    await session.send("Page.navigate", { url: vite.url + path });
    await waitFor(`document.readyState === "complete"`);
    await evaluate(`(() => {
      const style = document.createElement("style");
      style.textContent = ${JSON.stringify(HIDE_TOASTS_CSS)};
      document.head.append(style);
      document.documentElement.dataset.hideToasts = "1";
    })()`);
    await settle(milliseconds);
  }

  async function waitFor(expression, timeout = 30000) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      if (await evaluate(expression).catch(() => false)) return;
      await wait(150);
    }
    throw new Error(`Timed out waiting for: ${expression}`);
  }

  const waitForText = (text, timeout) =>
    waitFor(
      `document.body.innerText.includes(${JSON.stringify(text)})`,
      timeout,
    );

  /** Click the first visible element whose text contains `text`. */
  async function click(text, selector = "button, a, [role=menuitem]") {
    const clicked = await evaluate(`(() => {
      const target = [...document.querySelectorAll(${JSON.stringify(selector)})]
        .find((element) => element.offsetParent !== null &&
          element.textContent.trim().includes(${JSON.stringify(text)}));
      if (!target) return false;
      target.scrollIntoView({ block: "center" });
      target.click();
      return true;
    })()`);
    if (!clicked) throw new Error(`Nothing to click for "${text}"`);
    await wait(700);
  }

  /** Opens a Radix menu, which listens for pointerdown rather than click. */
  async function openMenu(text) {
    const opened = await evaluate(`(() => {
      const target = [...document.querySelectorAll("button")].find((b) =>
        b.offsetParent !== null && b.textContent.trim() === ${JSON.stringify(text)});
      if (!target) return false;
      target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      return true;
    })()`);
    if (!opened) throw new Error(`No menu button "${text}"`);
    await wait(500);
  }

  /** Close an open dialog with a real Escape key press. */
  async function closeDialog() {
    for (const type of ["keyDown", "keyUp"]) {
      await session.send("Input.dispatchKeyEvent", {
        type,
        key: "Escape",
        code: "Escape",
        windowsVirtualKeyCode: 27,
      });
    }
    await waitFor(`!document.querySelector("[role=dialog]")`);
    await wait(300);
  }

  /** Close an open menu with a real Escape key press. */
  async function closeMenu() {
    for (const type of ["keyDown", "keyUp"]) {
      await session.send("Input.dispatchKeyEvent", {
        type,
        key: "Escape",
        code: "Escape",
        windowsVirtualKeyCode: 27,
      });
    }
    await waitFor(`!document.querySelector("[role=menu]")`);
    await wait(300);
  }

  /** Move the real pointer, so hover states (chart tooltips) appear. */
  async function hover(x, y) {
    await session.send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x,
      y,
    });
    await wait(900);
  }

  /** A real click at a point (CSS px), as a user's pointer would make. */
  async function pointerClick({ x, y }) {
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
      await session.send("Input.dispatchMouseEvent", {
        type,
        x,
        y,
        button: "left",
        clickCount: 1,
      });
    }
    await wait(300);
  }

  async function typeInto(selector, text) {
    await evaluate(`(() => {
      const field = document.querySelector(${JSON.stringify(selector)});
      field.scrollIntoView({ block: "center" });
      field.focus();
      // Replace, not append to, whatever the field starts with.
      field.select();
    })()`);
    await session.send("Input.insertText", { text });
    await wait(150);
  }

  /**
   * Bounding boxes (CSS px) for callouts, keyed by name. Each query is
   * [selector, text?, minHeight?, excludeText?, nth?]. Among visible matches
   * that contain the text (and not excludeText) and are at least minHeight
   * tall, the innermost ones are kept and the nth is returned, so "the card
   * that says over budget" finds the card rather than the page around it.
   */
  async function rects(queries) {
    return evaluate(`(() => {
      const found = {};
      for (const [name, [selector, text, minHeight = 0, exclude, nth = 0]] of Object.entries(${JSON.stringify(queries)})) {
        const candidates = [...document.querySelectorAll(selector)].filter((element) => {
          // getClientRects (not offsetParent) so fixed dialogs count as visible.
          if (element.getClientRects().length === 0) return false;
          if (text && !element.textContent.includes(text)) return false;
          if (exclude && element.textContent.includes(exclude)) return false;
          const box = element.getBoundingClientRect();
          return box.width > 0 && box.height >= minHeight;
        });
        const innermost = candidates.filter(
          (element) => !candidates.some((other) => other !== element && element.contains(other)),
        );
        const match = innermost[nth];
        if (!match) continue;
        const box = match.getBoundingClientRect();
        found[name] = { x: box.x + scrollX, y: box.y + scrollY, width: box.width, height: box.height };
      }
      return found;
    })()`);
  }

  /**
   * Screenshot the viewport (or a taller slice of the page when `fullHeight`
   * is set) and record it in the manifest with any element boxes.
   */
  async function shot(
    name,
    { queries = {}, fullHeight, clip, toasts = false } = {},
  ) {
    await evaluate(
      `document.documentElement.toggleAttribute("data-hide-toasts", ${!toasts})`,
    );
    await wait(250);
    const metrics = await session.send("Page.getLayoutMetrics");
    const width = metrics.cssLayoutViewport.clientWidth;
    let height = metrics.cssLayoutViewport.clientHeight;
    if (fullHeight) {
      height = Math.min(fullHeight, metrics.cssContentSize.height);
    }
    const area = clip ?? { x: 0, y: 0, width, height };
    const { data } = await session.send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: Boolean(fullHeight || clip),
      clip: { ...area, scale: 1 },
    });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, "base64"));
    manifest.screens[name] = {
      width: area.width,
      height: area.height,
      originX: area.x,
      originY: area.y,
      rects: await rects(queries),
    };
    console.log(`  ✓ ${name}`);
  }

  async function chooseCsv() {
    const { root } = await session.send("DOM.getDocument", { depth: -1 });
    const { nodeId } = await session.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector: 'input[type=file][accept=".csv"]',
    });
    await session.send("DOM.setFileInputFiles", { nodeId, files: [csvPath] });
    await waitForText("Import settings");
    await wait(800);
  }

  async function setTheme(theme) {
    await evaluate(`localStorage.setItem("vite-ui-theme", "${theme}")`);
  }

  async function openLedger(name) {
    await evaluate(`(() => {
      let card = [...document.querySelectorAll("h2")].find((h) => h.textContent.trim() === ${JSON.stringify(name)});
      while (card && typeof card.onclick !== "function") card = card.parentElement;
      card.click();
    })()`);
    await waitFor(`location.pathname === "/dashboard"`);
    await settle(2500);
  }

  try {
    // ── Demo data, generated by the app itself ─────────────────────────────
    console.log("• Generating the app's demo data");
    await viewport(DESKTOP);
    await goto("/ledgers");
    await setTheme("dark");
    await goto("/ledgers");
    await click("Generate demo data");
    // The app reloads the page once generation has finished; a marker on
    // window tells us when that reload has happened.
    await evaluate(`window.__beforeDemoReload = true`);
    // The confirmation only appears when ledgers already exist; a fresh
    // profile has none, so the data is made straight away.
    await click("Generate data", "[role=alertdialog] button").catch(() => {});
    await waitFor(
      `window.__beforeDemoReload === undefined && document.readyState === "complete" &&
        document.body.innerText.includes("Home Budget")`,
      180000,
    );
    await goto("/ledgers", 2000);
    await shot("desktop-ledgers-dark");
    await openLedger("Home Budget");

    // Six everyday payees this ledger has already categorised.
    const payees = await evaluate(`(async () => {
      const { db } = await import("/src/lib/dexieDB.ts");
      const ledgerId = localStorage.getItem("activeLedgerId");
      const history = await db.transactions.where("user_id").equals(ledgerId).toArray();
      const picked = new Map();
      for (const row of history) {
        if (!row.vendor || !row.category || row.transfer_id) continue;
        if (row.category === "Transfer" || row.amount >= 0 || row.amount < -250) continue;
        if (row.account !== "Joint Checking" || picked.has(row.vendor)) continue;
        picked.set(row.vendor, { vendor: row.vendor, amount: row.amount });
      }
      return [...picked.values()].slice(0, 6);
    })()`);
    if (payees.length < 4) {
      const sample = await evaluate(`(async () => {
        const { db } = await import("/src/lib/dexieDB.ts");
        const ledgerId = localStorage.getItem("activeLedgerId");
        const rows = await db.transactions.toArray();
        return JSON.stringify({ ledgerId, total: rows.length, sample: rows.slice(0, 2) });
      })()`);
      throw new Error(`Demo ledger has too little history: ${sample}`);
    }
    // Dated today so the new rows sit at the top of the page the list opens
    // on (it opens on today's page, so rows dated later land a page before).
    const today = await evaluate(`(() => {
      const now = new Date();
      const pad = (value) => String(value).padStart(2, "0");
      return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
    })()`);
    writeFileSync(csvPath, bankExport(payees, today));

    // ── Desktop, dark ──────────────────────────────────────────────────────
    console.log("• Desktop screens (dark)");
    await shot("desktop-dashboard-dark", {
      fullHeight: 1500,
      queries: {
        overview: ["div", "Overview", 110],
        runway: ["div", "Monthly stats", 200],
        spending: ["div", "Spending by category", 300],
      },
    });
    await goto("/transactions", 2200);
    await shot("desktop-transactions-dark", {
      queries: { actions: ["button", "Actions"] },
    });
    // The film opens the real Actions menu before "Import CSV".
    await openMenu("Actions");
    await shot("desktop-import-menu-dark", {
      queries: {
        actions: ["button", "Actions"],
        menu: ["[role=menu]"],
        importItem: ["[role=menuitem]", "Import CSV"],
      },
    });
    await closeMenu();

    // CSV import: the real two-step dialog.
    const accountFilter = await evaluate(
      `localStorage.getItem("filter_selectedAccounts")`,
    );
    await chooseCsv();
    await shot("desktop-import-settings-dark", {
      queries: { dialog: ["[role=dialog]"], preview: ["[role=dialog] table"] },
    });
    await click("Next", "[role=dialog] button");
    await waitForText("Map columns");
    await wait(900);
    await shot("desktop-import-map-dark", {
      queries: { dialog: ["[role=dialog]"] },
    });
    await click("Import transactions", "[role=dialog] button");
    await wait(1200);
    // The importer asks first when rows look like ones already in the
    // ledger; import them all, as the film's story expects.
    await click("Import all", "[role=alertdialog] button").catch(() => {});
    await wait(2000);
    // The importer narrows the list to the imported accounts; put the
    // account filter back so later screens show the whole ledger.
    await evaluate(`(() => {
      const previous = ${JSON.stringify(accountFilter)};
      if (previous === null) localStorage.removeItem("filter_selectedAccounts");
      else localStorage.setItem("filter_selectedAccounts", previous);
    })()`);
    await goto("/transactions", 2200);
    await waitFor(
      `document.querySelector("table")?.innerText.includes("Uncategorized")`,
    );
    await shot("desktop-transactions-imported-dark", {
      queries: {
        table: ["table"],
        header: ["thead"],
        firstRow: ["tbody tr"],
        categoryHeader: ["th", "Category"],
        subCategoryHeader: ["th", "Sub-category"],
        actions: ["button", "Actions"],
      },
    });
    // ...and again before "Categorize missing".
    await openMenu("Actions");
    await shot("desktop-categorize-menu-dark", {
      queries: {
        actions: ["button", "Actions"],
        menu: ["[role=menu]"],
        categorizeItem: ["[role=menuitem]", "Categorize missing"],
      },
    });
    await closeMenu();

    // Optional AI: off until switched on; what turning it on means.
    await goto("/ai-providers", 1800);
    const aiOff = await evaluate(
      `[...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Turn on AI")`,
    );
    if (aiOff) await click("Turn on AI");
    await settle(1200);
    // A provider, so "Categorize missing" can run (history matches first).
    standIn = await startStandIn({ port: await freePort() });
    await click("Add AI provider");
    await waitForText("Save provider");
    await typeInto("[role=dialog] input[name=name]", "Local model");
    await typeInto("[role=dialog] input[name=model]", "llama3.1");
    await typeInto("[role=dialog] input[name=baseUrl]", standIn.url);
    await typeInto("[role=dialog] input[name=apiKey]", "local");
    await wait(400);
    // The real form, pointed at a model on this computer.
    await shot("desktop-ai-provider-dark", {
      queries: {
        dialog: ["[role=dialog]"],
        endpoint: ["[role=dialog] input[name=baseUrl]"],
      },
    });
    // The website refuses to save a model on this computer (only the desktop
    // app can reach one), and this capture runs the website. The film shows
    // the desktop app, so save the provider the way the desktop app's form
    // would: through the app's own data provider, key kept locally.
    await closeDialog();
    await evaluate(`(async () => {
      const { LocalDataProvider } = await import("/src/providers/LocalDataProvider.ts");
      const { writeAiApiKeyToStorage } = await import("/src/constants/aiApiKeyStorage.ts");
      const created = await new LocalDataProvider().addAIProvider({
        name: "Local model",
        type: "OPENAI",
        baseUrl: ${JSON.stringify(standIn.url)},
        model: "llama3.1",
        isDefault: true,
      });
      writeAiApiKeyToStorage(created.id, "local");
    })()`);
    await goto("/ai-providers", 1800);
    await settle(1200);
    // The saved provider's card ("In use").
    await shot("desktop-ai-providers-dark", {
      queries: {
        row: ["div", "In use", 120],
        title: ["h1"],
      },
    });
    await shot("desktop-settings-ai-dark", {
      clip: { x: 0, y: 0, width: 1440, height: 580 },
    });

    // "Categorize missing": matched from the ledger's own history.
    await goto("/transactions", 2200);
    await openMenu("Actions");
    await click("Categorize missing", "[role=menuitem]");
    // With a working provider the app asks before sending payee names; the
    // question can take a moment to appear.
    const consentButton = `[...document.querySelectorAll("[role=alertdialog] button")].some((b) => b.textContent.trim() === "Allow")`;
    await waitFor(
      `${consentButton} || !document.querySelector("table")?.innerText.includes("Uncategorized")`,
      15000,
    ).catch(async () => {
      console.log(
        "  state:",
        await evaluate(
          `JSON.stringify({ menu: !!document.querySelector("[role=menu]"), dialogs: [...document.querySelectorAll("[role=alertdialog],[role=dialog]")].map((d) => d.innerText.slice(0, 200)), toasts: [...document.querySelectorAll("[data-sonner-toast]")].map((d) => d.innerText) })`,
        ),
      );
      throw new Error("Categorize missing did nothing");
    });
    if (await evaluate(consentButton))
      await click("Allow", "[role=alertdialog] button");
    await waitFor(
      `!document.querySelector("table")?.innerText.includes("Uncategorized")`,
    );
    await settle(1200);
    await shot("desktop-transactions-categorized-dark", {
      toasts: true,
      queries: {
        table: ["table"],
        header: ["thead"],
        firstRow: ["tbody tr"],
        categoryHeader: ["th", "Category"],
        subCategoryHeader: ["th", "Sub-category"],
        categorize: ["button", "Actions"],
        toast: ["li, [data-sonner-toast]", "Categorized", 40],
      },
    });

    // Which budgets the demo creates, and their order, varies from run to
    // run (it depends on async timing); the film frames whichever on-track
    // and over-budget cards share a page, so step through the pages until
    // one shows both.
    await goto("/budgets", 2400);
    let budgetRects;
    for (let page = 1; ; page++) {
      await shot("desktop-budgets-dark", {
        queries: {
          summary: ["div", "Avg. monthly budget", 90],
          overBudget: ["div", "over budget", 160],
          onTrack: ["div", "On track", 160],
          remaining: ["div", "remaining", 160, "-€"],
          activeBudgets: ["h2, h3, div", "Active budgets", 20],
        },
      });
      // Only cards wholly on screen count: a card below the fold is not in
      // the screenshot, and framing it would show an empty box.
      const onScreen = (box) => box && box.y >= 0 && box.y + box.height <= 900;
      // Prefer a card the app itself labels "On track", else one with money
      // remaining.
      budgetRects = manifest.screens["desktop-budgets-dark"].rects;
      if (!onScreen(budgetRects.onTrack)) delete budgetRects.onTrack;
      if (onScreen(budgetRects.remaining))
        budgetRects.onTrack ??= budgetRects.remaining;
      if (budgetRects.onTrack && onScreen(budgetRects.overBudget)) break;
      const next = await evaluate(`(() => {
        const button = document.querySelector('button[aria-label="Next page"]');
        if (!button || button.disabled) return false;
        button.click();
        return true;
      })()`);
      if (!next)
        throw new Error(
          `No budgets page shows both an on-track and an over-budget card (checked ${page}). Run the capture again.`,
        );
      await settle(1200);
    }
    await goto("/insights", 2400);
    await shot("desktop-insights-dark", {
      queries: {
        // Two over-budget cards (Groceries and Dining Out); the page has no
        // separate alert list any more.
        alertA: ["div", "over budget", 140, null, 1],
        alertB: ["div", "over budget", 140, null, 2],
      },
    });
    await goto("/analytics", 2800);
    await shot("desktop-analytics-dark", { fullHeight: 1500 });

    // The same chart as line, bar and pie, each with what hovering (or, for
    // the pie, clicking a slice) reveals. A taller viewport keeps the whole
    // chart card and the breakdown under it on screen without scrolling, so
    // every state lines up pixel for pixel. The pointer rests on the page
    // title between states so no hover leaks into the plain shots.
    await viewport(TALL_DESKTOP);
    await goto("/analytics", 2800);
    const chartQueries = {
      card: ["div", "1M", 420],
      total: ["div", "Total spent", 60],
      line: ["button[aria-label='Line chart']"],
      bar: ["button[aria-label='Bar chart']"],
      pie: ["button[aria-label='Pie chart']"],
      plot: [".recharts-wrapper"],
      tooltip: [".recharts-tooltip-wrapper", null, 20],
      breakdown: ["div", "By category", 200],
    };
    const restPointer = () => hover(720, 150);
    /** Also records where the pointer was, so the film's cursor lands there. */
    async function analyticsShot(name, pointer) {
      await shot(name, { queries: chartQueries });
      if (pointer) {
        manifest.screens[name].rects.pointer = {
          ...pointer,
          width: 0,
          height: 0,
        };
      }
    }
    const centreOf = (selector) =>
      evaluate(`(() => {
        const box = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
      })()`);
    const chartMode = async (label) => {
      await pointerClick(await centreOf(`button[aria-label='${label}']`));
      await restPointer();
      await wait(1400);
    };
    const tooltipShown = () =>
      waitFor(
        `document.querySelector(".recharts-tooltip-wrapper")?.innerText.trim().length > 0`,
      );

    await restPointer();
    await analyticsShot("desktop-analytics-line-dark");
    const linePoint = await evaluate(`(() => {
      const plot = document.querySelector(".recharts-cartesian-grid").getBoundingClientRect();
      return { x: Math.round(plot.x + plot.width * 0.66), y: Math.round(plot.y + plot.height * 0.5) };
    })()`);
    await hover(linePoint.x, linePoint.y);
    await tooltipShown();
    await analyticsShot("desktop-analytics-line-hover-dark", linePoint);

    await chartMode("Bar chart");
    await analyticsShot("desktop-analytics-bar-dark");
    // Hover the tallest bar.
    const barPoint = await evaluate(`(() => {
      const bars = [...document.querySelectorAll(".recharts-bar-rectangle path, .recharts-bar-rectangle rect")]
        .map((element) => element.getBoundingClientRect())
        .filter((box) => box.height > 2);
      const tallest = bars.sort((a, b) => b.height - a.height)[0];
      return { x: Math.round(tallest.x + tallest.width / 2), y: Math.round(tallest.y + tallest.height * 0.4) };
    })()`);
    await hover(barPoint.x, barPoint.y);
    await tooltipShown();
    await analyticsShot("desktop-analytics-bar-hover-dark", barPoint);

    await chartMode("Pie chart");
    await analyticsShot("desktop-analytics-pie-dark");
    // Click the largest slice: the centre label shows its name and total.
    const piePoint = await evaluate(`(() => {
      const sectors = [...document.querySelectorAll(".recharts-pie-sector")];
      const svg = sectors[0].closest("svg").getBoundingClientRect();
      const centre = { x: svg.x + svg.width / 2, y: svg.y + svg.height / 2 };
      const box = sectors[0].getBoundingClientRect();
      const dx = box.x + box.width / 2 - centre.x;
      const dy = box.y + box.height / 2 - centre.y;
      const length = Math.hypot(dx, dy) || 1;
      return { x: Math.round(centre.x + (dx / length) * 90), y: Math.round(centre.y + (dy / length) * 90) };
    })()`);
    await pointerClick(piePoint);
    await wait(1400);
    await analyticsShot("desktop-analytics-pie-active-dark", piePoint);
    await viewport(DESKTOP);

    await goto("/calendar", 2400);
    await shot("desktop-calendar-dark");
    await goto("/reports/essential", 2800);
    await shot("desktop-reports-essential-dark", {
      fullHeight: 1900,
      queries: {
        pdf: ["button", "PDF"],
        csv: ["button", "CSV"],
        netWorth: ["div", "Net worth statement", 150],
      },
    });
    await goto("/reports/advanced", 3200);
    const sankey = await evaluate(`(() => {
      const heading = [...document.querySelectorAll("h1,h2,h3,div")].find((e) => e.textContent.trim().startsWith("Money flow"));
      let card = heading;
      while (card && card.getBoundingClientRect().height < 500) card = card.parentElement;
      card.scrollIntoView({ block: "center" });
      const box = card.getBoundingClientRect();
      return { x: box.x + scrollX, y: box.y + scrollY, width: box.width, height: Math.min(box.height, 1100) };
    })()`);
    await wait(1200);
    await shot("desktop-reports-sankey-dark", { clip: sankey });

    // Screens the earlier chapters never show, for the devices and montage.
    for (const [path, name, milliseconds = 2400] of [
      ["/accounts", "accounts"],
      ["/currencies", "currencies"],
      ["/scheduled", "scheduled"],
      ["/categories", "categories"],
      ["/vendors", "vendors"],
      ["/backup", "backup"],
    ]) {
      await goto(path, milliseconds);
      await shot(`desktop-${name}-dark`);
    }

    // ── Desktop, light (the gold and navy mark) ────────────────────────────
    console.log("• Desktop screens (light)");
    await setTheme("light");
    await goto("/ledgers", 2000);
    await shot("desktop-ledgers-light");
    await goto("/dashboard", 2600);
    await shot("desktop-dashboard-light");
    await goto("/transactions", 2200);
    await shot("desktop-transactions-light");
    await goto("/budgets", 2400);
    await shot("desktop-budgets-light");
    await goto("/reports/essential", 2800);
    await shot("desktop-reports-essential-light");

    // ── Tablet (landscape) ─────────────────────────────────────────────────
    console.log("• Tablet screens");
    await viewport(TABLET);
    await setTheme("light");
    await goto("/budgets", 2600);
    await shot("tablet-budgets-light");
    await setTheme("dark");
    await goto("/calendar", 2600);
    await shot("tablet-calendar-dark");
    await setTheme("light");
    for (const name of ["insights", "scheduled", "accounts"]) {
      await goto(`/${name}`, 2600);
      await shot(`tablet-${name}-light`);
    }

    // ── Mobile ─────────────────────────────────────────────────────────────
    console.log("• Mobile screens");
    await viewport(MOBILE);
    for (const theme of ["dark", "light"]) {
      await setTheme(theme);
      await goto("/transactions", 2600);
      await shot(`mobile-transactions-${theme}`, { fullHeight: 2400 });
      await goto("/budgets", 2600);
      await shot(`mobile-budgets-${theme}`, { fullHeight: 2400 });
      await goto("/analytics", 3000);
      await shot(`mobile-analytics-${theme}`, { fullHeight: 2400 });
      await goto("/ledgers", 2000);
      await shot(`mobile-ledgers-${theme}`);
    }
    await setTheme("dark");
    for (const name of ["calendar", "insights", "accounts"]) {
      await goto(`/${name}`, 2800);
      await shot(`mobile-${name}-dark`, { fullHeight: 2400 });
    }

    writeFileSync(
      join(OUT, "manifest.json"),
      JSON.stringify(manifest, null, 2),
    );
    console.log(
      `✓ ${Object.keys(manifest.screens).length} screens → out/screens/`,
    );
  } catch (error) {
    // Leave evidence of where the flow went wrong.
    const { data } = await session.send("Page.captureScreenshot", {
      format: "png",
    });
    writeFileSync(join(OUT, "_failure.png"), Buffer.from(data, "base64"));
    console.error("  (screenshot of the failure: out/screens/_failure.png)");
    throw error;
  } finally {
    browser.close();
    vite.stop();
    await standIn?.close();
    await wait(300);
    // Chromium may still be flushing its profile; never mask the real error.
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    } catch {
      console.warn(`  (could not remove temporary profile ${profile})`);
    }
  }
}

main().catch((error) => {
  console.error(`\n✗ ${error.stack ?? error}`);
  process.exit(1);
});
