/**
 * Renders "Pocket and desk" to an MP4.
 *
 *   node marketing/showreel/pocket-desk/render.mjs              # 1920×1080
 *   node marketing/showreel/pocket-desk/render.mjs --shape tall # 1080×1920
 *   ... --stills 2,12,20    PNG stills to check a moment
 *   ... --draft             half size, quick look (not copied to ../final/)
 *   ... --reuse             new sound on the last run's frames
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, createReadStream, existsSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { writeWav } from "../calmScore.mjs";
import { ensureFonts } from "../lib/fonts.mjs";
import { renderScore } from "./score.mjs";
import { DURATION, FPS, SHAPES } from "./timeline.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? "playwright");

const HERE = import.meta.dirname;
const OUT = path.join(HERE, "out");
const ROOT = path.join(HERE, "../.."); // marketing/: the film uses its neighbours
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const shape = option("shape") ?? "wide";
if (!SHAPES[shape]) throw new Error(`Unknown shape "${shape}"`);
const draft = flag("draft");
const ffmpeg = process.env.FFMPEG_PATH ?? "ffmpeg";

const TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".mjs": "text/javascript",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};
const server = createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!file.startsWith(ROOT) || !existsSync(file))
    return void res.writeHead(404).end();
  res.writeHead(200, {
    "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
  });
  createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = `http://127.0.0.1:${server.address().port}/showreel/pocket-desk/film.html?shape=${shape}`;

mkdirSync(path.join(OUT, "stills"), { recursive: true });
await ensureFonts(OUT);
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chromium" },
);
async function openPage() {
  const page = await browser.newPage({
    viewport: SHAPES[shape],
    deviceScaleFactor: draft ? 0.5 : 1,
  });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.__filmReady || window.__filmError);
  const error = await page.evaluate(() => window.__filmError);
  if (error) throw new Error(error);
  return page;
}

function encode(dir) {
  const wav = path.join(OUT, "score.wav");
  writeWav(wav, renderScore(), 48000);
  const name = `vaulted-money-pocket-desk${shape === "tall" ? "-vertical" : ""}${draft ? "-draft" : ""}.mp4`;
  const target = path.join(OUT, name);
  const result = spawnSync(
    ffmpeg,
    [
      ...["-y", "-v", "error", "-framerate", String(FPS)],
      ...["-i", path.join(dir, "f%05d.jpg"), "-i", wav],
      ...["-af", "loudnorm=I=-14:TP=-1.5:LRA=11"],
      ...["-c:v", "libx264", "-preset", "slow", "-g", "60"],
      ...["-crf", draft ? "26" : "19", "-pix_fmt", "yuv420p"],
      ...["-movflags", "+faststart", "-c:a", "aac", "-b:a", "192k"],
      ...["-ar", "48000", "-t", String(DURATION), target],
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0) throw new Error("ffmpeg failed");
  console.log(`✓ ${target}`);
  if (draft) return;
  const final = path.join(HERE, "../final", name);
  copyFileSync(target, final);
  console.log(`✓ ${final}`);
}

try {
  const stills = option("stills")?.split(",").map(Number);
  if (stills) {
    const page = await openPage();
    for (const t of stills) {
      await page.evaluate((s) => window.__render(s), t);
      const file = `${shape}-t${t.toFixed(2).padStart(5, "0")}.png`;
      await page.screenshot({ path: path.join(OUT, "stills", file) });
    }
    console.log(`✓ ${path.join(OUT, "stills")}`);
  } else {
    const dir = path.join(OUT, `frames-${shape}${draft ? "-draft" : ""}`);
    mkdirSync(dir, { recursive: true });
    const frames = Math.round(DURATION * FPS);
    let next = 0;
    if (!flag("reuse"))
      await Promise.all(
        Array.from({ length: Number(option("workers") ?? 4) }, async () => {
          const page = await openPage();
          for (let n = next++; n < frames; n = next++) {
            await page.evaluate((s) => window.__render(s), n / FPS);
            await page.screenshot({
              path: path.join(dir, `f${String(n).padStart(5, "0")}.jpg`),
              type: "jpeg",
              quality: 95,
            });
          }
        }),
      );
    encode(dir);
  }
} finally {
  await browser.close();
  server.close();
}
