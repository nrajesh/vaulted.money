/**
 * Records the journey film as a video for YouTube and social posts:
 * 3840×2160 (the page at 1920×1080, rendered at 2×), 30 fps, with its
 * soundtrack, into `marketing/journey/out/vaulted-money-journey-4k.mp4`.
 *
 *   node marketing/journey/record.mjs [--theme dark|light] [--fps 30] [--scale 2] [--workers 3]
 *
 * Nothing runs on the wall clock. A virtual clock replaces the page's timers,
 * and every CSS transition is paused and set to the virtual time before each
 * frame, so the output is the same on every run. The music comes from the
 * page's own synthesiser, rendered on the same clock into an
 * OfflineAudioContext, so it stays in step with the picture.
 *
 * Needs Chromium (see ../showreel/lib/chrome.mjs) and ffmpeg with libx264.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildJourney } from "../../scripts/build-journey.mjs";
import { launchChrome } from "../showreel/lib/chrome.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "out");

const option = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index > -1 ? process.argv[index + 1] : fallback;
};
const theme = option("theme", "dark");
const fps = Number(option("fps", 30));
const scale = Number(option("scale", 2));
const workers = Number(option("workers", 3));
const width = 1920;
const height = 1080;
const sampleRate = 48000;
const ffmpegPath = process.env.FFMPEG_PATH || "ffmpeg";

/** Injected before the page's scripts: a clock that only moves when told. */
const VIRTUAL_CLOCK = `(() => {
  let now = 0, seq = 0;
  const timers = new Map();
  const add = (fn, ms, args, repeat) => {
    const delay = Math.max(repeat ? 1 : 0, Number(ms) || 0);
    timers.set(++seq, { fn, at: now + delay, delay, args, repeat });
    return seq;
  };
  window.setTimeout = (fn, ms, ...args) => add(fn, ms, args, false);
  window.setInterval = (fn, ms, ...args) => add(fn, ms, args, true);
  window.clearTimeout = window.clearInterval = (id) => timers.delete(id);
  window.requestAnimationFrame = (fn) => add(() => fn(now), 16, [], false);
  window.cancelAnimationFrame = (id) => timers.delete(id);
  const epoch = Date.now();
  Date.now = () => epoch + now;
  performance.now = () => now;
  window.__virtualNow = () => now;
  // Pin every animation (CSS transitions included) to the virtual clock.
  // getAnimations() flushes styles, so an animation is stamped at the moment
  // the change that started it was made.
  const pin = () => {
    for (const animation of document.getAnimations()) {
      if (animation.__start === undefined) {
        animation.__start = now;
        animation.pause();
      }
      animation.currentTime = now - animation.__start;
    }
  };
  window.__advance = (ms) => {
    const end = now + ms;
    for (;;) {
      let nextId = null, next = null;
      for (const [id, timer] of timers) {
        if (timer.at <= end && (!next || timer.at < next.at)) { nextId = id; next = timer; }
      }
      if (!next) break;
      now = next.at;
      if (next.repeat) next.at += next.delay; else timers.delete(nextId);
      pin();
      if (typeof next.fn === "function") next.fn(...next.args);
      pin();
    }
    now = end;
    pin();
  };
})();`;

/** Injected for the sound pass: the page's AudioContext becomes an offline one on the virtual clock. */
const offlineAudio = (seconds) => `(() => {
  const offline = new OfflineAudioContext(2, Math.ceil(${sampleRate} * ${seconds}), ${sampleRate});
  window.__offline = offline;
  const fake = new Proxy(offline, {
    get(target, key) {
      if (key === "currentTime") return window.__virtualNow() / 1000;
      if (key === "state") return "running";
      if (key === "resume" || key === "suspend") return () => Promise.resolve();
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  window.AudioContext = window.webkitAudioContext = function () { return fake; };
})();`;

/** Hides the player controls and starts the film, as a viewer pressing Play would. */
const START = `(() => {
  const style = document.createElement("style");
  style.textContent = "#bar,#open{display:none!important}";
  document.head.append(style);
  __film.layout();
  return __film.S.reduce((total, _scene, index) => total + __film.dur(index), 0);
})()`;

async function openFilm(pageUrl, extraScript) {
  const browser = await launchChrome({
    width,
    height,
    deviceScaleFactor: scale,
  });
  const { session } = browser;
  await session.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: theme }],
  });
  await session.send("Page.addScriptToEvaluateOnNewDocument", {
    source: VIRTUAL_CLOCK + (extraScript ?? ""),
  });
  const loaded = new Promise((resolve) =>
    session.on("Page.loadEventFired", resolve),
  );
  await session.send("Page.navigate", { url: pageUrl });
  await loaded;
  // The load event can come from the blank page; wait for the film itself.
  for (let attempt = 0; ; attempt++) {
    if (await session.evaluate("!!window.__film")) break;
    if (attempt > 100) throw new Error("The film did not load");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const lengthMs = await session.evaluate(START);
  return { browser, session, lengthMs };
}

function writeWav(file, left, right) {
  const frames = left.length;
  const buffer = Buffer.alloc(44 + frames * 4);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + frames * 4, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(frames * 4, 40);
  const clamp = (value) => Math.round(Math.max(-1, Math.min(1, value)) * 32767);
  for (let i = 0; i < frames; i++) {
    buffer.writeInt16LE(clamp(left[i]), 44 + i * 4);
    buffer.writeInt16LE(clamp(right[i]), 46 + i * 4);
  }
  fs.writeFileSync(file, buffer);
}

async function renderSound(pageUrl, seconds, file) {
  const { browser, session } = await openFilm(pageUrl, offlineAudio(seconds));
  try {
    await session.evaluate(
      "__film.music.start(); __film.hideOpen(); __film.setPlay(true); __film.go(0); true",
    );
    await session.evaluate(`__advance(${seconds * 1000}); true`);
    // Fetch the rendered audio in slices to keep each message small.
    await session.evaluate(
      "__offline.startRendering().then((b) => { window.__sound = b; return true; })",
    );
    const total = Math.ceil(sampleRate * seconds);
    const left = new Float32Array(total);
    const right = new Float32Array(total);
    const slice = sampleRate * 10;
    for (let start = 0; start < total; start += slice) {
      const [l, r] = await session.evaluate(
        `[0, 1].map((c) => Array.from(__sound.getChannelData(c).subarray(${start}, ${start + slice}), (v) => Math.round(v * 1e5) / 1e5))`,
      );
      left.set(l, start);
      right.set(r, start);
    }
    writeWav(file, left, right);
  } finally {
    browser.close();
  }
}

async function renderFrames(pageUrl, frameDir, firstFrame, lastFrame) {
  const { browser, session } = await openFilm(pageUrl);
  try {
    await session.evaluate(
      "__film.hideOpen(); __film.setPlay(true); __film.go(0); true",
    );
    const frameMs = 1000 / fps;
    let time = 0;
    for (let frame = firstFrame; frame < lastFrame; frame++) {
      const target = frame * frameMs;
      await session.evaluate(`__advance(${target - time}); true`);
      time = target;
      const { data } = await session.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 95,
        captureBeyondViewport: false,
      });
      fs.writeFileSync(
        path.join(frameDir, `${String(frame).padStart(5, "0")}.jpg`),
        Buffer.from(data, "base64"),
      );
      if (frame % (fps * 5) === 0) {
        console.log(`  frame ${frame} (${(target / 1000).toFixed(1)} s)`);
      }
    }
  } finally {
    browser.close();
  }
}

const site = path.join(out, "site");
buildJourney(site);
const pageUrl = pathToFileURL(path.join(site, "journey", "index.html")).href;

// The film's own length (every scene's duration), plus a second of rest.
const probe = await openFilm(pageUrl);
const seconds = probe.lengthMs / 1000 + 1;
probe.browser.close();
const frameCount = Math.ceil(seconds * fps);
console.log(
  `• ${seconds.toFixed(1)} s, ${frameCount} frames at ${width * scale}×${height * scale}, ${theme} theme`,
);

const audioFile = path.join(out, "soundtrack.wav");
console.log("• Rendering the soundtrack");
await renderSound(pageUrl, seconds, audioFile);

const frameDir = path.join(out, "frames");
fs.rmSync(frameDir, { recursive: true, force: true });
fs.mkdirSync(frameDir, { recursive: true });
console.log(`• Rendering frames with ${workers} browsers`);
const chunk = Math.ceil(frameCount / workers);
await Promise.all(
  Array.from({ length: workers }, (_, index) =>
    renderFrames(
      pageUrl,
      frameDir,
      index * chunk,
      Math.min(frameCount, (index + 1) * chunk),
    ),
  ),
);

const video = path.join(
  out,
  `vaulted-money-journey-${scale >= 2 ? "4k" : "hd"}${theme === "dark" ? "" : `-${theme}`}.mp4`,
);
console.log("• Encoding");
const encode = spawnSync(
  ffmpegPath,
  [
    "-y",
    "-loglevel",
    "error",
    "-framerate",
    String(fps),
    "-i",
    path.join(frameDir, "%05d.jpg"),
    "-i",
    audioFile,
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "16",
    "-pix_fmt",
    "yuv420p",
    // Loudness to YouTube's usual level, which does not boost quiet uploads.
    "-af",
    "loudnorm=I=-15:TP=-1.5:LRA=11",
    "-c:a",
    "aac",
    "-b:a",
    "320k",
    "-shortest",
    "-movflags",
    "+faststart",
    video,
  ],
  { stdio: "inherit" },
);
if (encode.status !== 0) throw new Error("ffmpeg failed");
fs.rmSync(frameDir, { recursive: true, force: true });

// The YouTube thumbnail (thumbnail.html), at 1280×720.
const thumb = await launchChrome({ width: 1280, height: 720 });
try {
  const loaded = new Promise((resolve) =>
    thumb.session.on("Page.loadEventFired", resolve),
  );
  await thumb.session.send("Page.navigate", {
    url: pathToFileURL(path.join(here, "thumbnail.html")).href,
  });
  await loaded;
  await new Promise((resolve) => setTimeout(resolve, 300));
  const { data } = await thumb.session.send("Page.captureScreenshot", {
    format: "jpeg",
    quality: 92,
  });
  fs.writeFileSync(
    path.join(out, "thumbnail.jpg"),
    Buffer.from(data, "base64"),
  );
} finally {
  thumb.close();
}
console.log(`✓ ${path.relative(process.cwd(), video)}`);
