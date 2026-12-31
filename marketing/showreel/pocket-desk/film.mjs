/**
 * "Pocket and desk": the picture. As in ../vault/film.mjs, every frame is a
 * function of time: `window.__render(seconds)` poses the whole stage.
 * `?shape=tall` gives the vertical cut, which has poses of its own.
 */
import {
  ACTION,
  BADGES,
  C,
  CHAPTERS,
  CLIPS,
  DURATION,
  M,
  PROMPTS,
  SHAPES,
  TAGLINE,
  TERMINAL,
} from "./timeline.mjs";
import { clamp, ease, lerp, tween } from "../lib/motion.mjs";
import { logoSvg } from "../lib/logo.mjs";
import { kiosk } from "../../shared/kiosk.mjs";

const TALL = new URLSearchParams(location.search).get("shape") === "tall";
const { width: W, height: H } = SHAPES[TALL ? "tall" : "wide"];
const pick = (wide, tall) => (TALL ? tall : wide);

const stage = document.getElementById("stage");
stage.className = TALL ? "tall" : "";
stage.style.cssText = `width:${W}px;height:${H}px`;
const el = (markup) => {
  const t = document.createElement("template");
  t.innerHTML = markup.trim();
  return stage.appendChild(t.content.firstElementChild);
};
const set = (node, props) => {
  for (const [k, v] of Object.entries(props))
    if (node.style[k] !== String(v)) node.style[k] = v;
};
const show = (node, opacity, props = {}) =>
  set(node, {
    opacity,
    visibility: opacity > 0.002 ? "visible" : "hidden",
    ...props,
  });

// ── Things on the stage ─────────────────────────────────────────────────────
const PHONE = { w: 520, sw: 960, sh: 2088, pad: 12, bar: 0 };
const LAPTOP = { w: 1160, sw: 3200, sh: 2000, pad: 10, bar: 34 };
for (const d of [PHONE, LAPTOP]) d.h = (d.w * d.sh) / d.sw;

const kioskNode = el(`<div id="kiosk">${kiosk("4.50")}</div>`);
const laptop = el(
  `<div class="device laptop" style="width:${LAPTOP.w + 20}px"><div class="bar"><b></b><b></b><b></b></div><canvas width="${LAPTOP.sw}" height="${LAPTOP.sh}"></canvas><div class="deck"></div></div>`,
);
const phone = el(
  `<div class="device phone" style="width:${PHONE.w + 24}px"><canvas width="${PHONE.sw}" height="${PHONE.sh}"></canvas><i class="island"></i></div>`,
);
const phoneCtx = phone.querySelector("canvas").getContext("2d");
const laptopCtx = laptop.querySelector("canvas").getContext("2d");
const bill = el('<img id="bill" src="out/bills/greenleaf-grocers.png">');
const dots = "<b></b><b></b><b></b>";
const chat = (id, what) =>
  el(
    `<div class="win"><div class="bar">${dots}<span>LM Studio</span><em>Real ${what}, shortened</em></div><div class="chat"><div class="bubble">${PROMPTS[id]}</div><canvas class="crop"></canvas></div></div>`,
  );
const askWin = chat("ask", "answer");
const localWin = chat("local", "recording");
const termWin = el(
  `<div class="win"><div class="bar">${dots}<span>Terminal</span><em>Real reply, shortened</em></div><div class="term"><div class="cmd"></div>${TERMINAL.reply
    .map(
      ([name, balance, unit]) =>
        `<div class="row">${name.padEnd(22)}${balance.padStart(10)}  ${unit}</div>`,
    )
    .join("")}</div></div>`,
);
el('<div id="band"></div>');

// Neighbouring scenes with the same headline share one block of words; only
// the line under it changes.
const groups = [];
for (const scene of CHAPTERS.filter((c) => c.headline)) {
  const last = groups.at(-1);
  if (last?.headline === scene.headline) {
    last.end = scene.end;
    last.scenes.push(scene);
  } else groups.push({ ...scene, scenes: [scene] });
}
groups.forEach((group, i) => {
  const [plain, accent] = group.headline.split("*");
  const branded = i > 0;
  group.node = el(
    `<div class="cap">${branded ? `<div class="brand">${logoSvg(`cap${i}`, "dark")}Vaulted Money${group.label ? `<i>${group.label}</i>` : ""}</div>` : ""}<h1><span>${plain.trim()}</span><span class="accent">${accent}</span></h1>${group.scenes.some((s) => s.note) ? `<div class="notes">${group.scenes.map((s) => `<p>${s.note}</p>`).join("")}</div>` : ""}</div>`,
  );
});
const [first, second] = TAGLINE.split(", ");
const end = el(
  `<div id="end">${logoSvg("end", "dark")}<h2>Vaulted <em>Money</em></h2><div class="tag"><span class="a">${first},</span> <span class="b">${second}</span></div><div class="badges">${BADGES.map((b) => `<span>${b}</span>`).join("")}</div><div class="action">${ACTION}</div></div>`,
);
const black = el('<div id="black"></div>');

// ── Pictures ────────────────────────────────────────────────────────────────
const pictures = {};
const load = async (key, url) => {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`${url}: ${reply.status}`);
  pictures[key] = await createImageBitmap(await reply.blob());
};
/** The frame of a recording at `seconds` into the piece that was cut. */
const frameOf = (clip, seconds) => {
  const { fps, seconds: length } = CLIPS[clip];
  const n = clamp(Math.floor(seconds * fps) + 1, 1, Math.round(length * fps));
  return `${clip}/${String(n).padStart(3, "0")}`;
};

/** A photograph of the app under a drawn status bar, or a whole recording. */
function drawPhone(key) {
  const g = phoneCtx;
  const image = pictures[key];
  if (key.includes("/")) return g.drawImage(image, 0, 0, PHONE.sw, PHONE.sh);
  const top = (54 / 956) * PHONE.sh;
  // The strip takes the colour of the page's own top left corner.
  g.drawImage(image, 2, 2, 1, 1, 0, 0, PHONE.sw, top);
  g.drawImage(image, 0, top, PHONE.sw, PHONE.sh - top);
  g.fillStyle = "#fff";
  g.font = "700 38px 'Inter Tight'";
  g.fillText("9:41", 130, 74);
  g.fillText("5G", 780, 74);
}
/** The row both devices share, ringed. This mark is the film's, not the app's. */
function ring(g, x, y, w, h, p) {
  if (p <= 0) return;
  g.save();
  g.globalAlpha = p;
  g.lineWidth = g.canvas.width * 0.007;
  g.strokeStyle = "#86dede";
  g.shadowColor = "#86dede";
  g.shadowBlur = 40;
  g.beginPath();
  g.roundRect(
    x * g.canvas.width,
    y * g.canvas.height,
    w * g.canvas.width,
    h * g.canvas.height,
    24,
  );
  g.stroke();
  g.restore();
}

// ── Cameras ─────────────────────────────────────────────────────────────────
// A pose puts the screen's point (fx, fy) at (x, y) on the stage.
const CX = pick(1390, 540);
const CY = pick(540, 1060);
const at = (scale, fx, fy, ry = 0, x = CX, y = CY) => ({
  scale,
  fx,
  fy,
  ry,
  x,
  y,
});
function poseAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, b] = keys[i];
    if (t > t1) continue;
    const [t0, a] = keys[i - 1];
    const p = tween(t, t0, t1, ease.inOutCubic);
    return Object.fromEntries(
      Object.keys(a).map((k) => [k, lerp(a[k], b[k], p)]),
    );
  }
  return keys.at(-1)[1];
}
function place(node, spec, pose, opacity, blur = 0) {
  const ox = spec.pad + pose.fx * spec.w;
  const oy = spec.pad + spec.bar + pose.fy * spec.h;
  show(node, opacity, {
    left: `${pose.x - ox}px`,
    top: `${pose.y - oy}px`,
    transformOrigin: `${ox}px ${oy}px`,
    transform: `perspective(1800px) rotateY(${pose.ry}deg) scale(${pose.scale})`,
    filter: blur > 0.05 ? `blur(${blur}px)` : "none",
  });
}

const { note, scan, ahead, turn, ask, script, both } = C;
const phoneKeys = [
  [M.phoneUp, at(pick(0.92, 1.12), 0.5, pick(0.5, 0.3), -8)],
  [note.start + 0.3, at(pick(0.92, 1.15), 0.5, pick(0.5, 0.3), -5)],
  [note.start + 1.7, at(pick(1.3, 1.45), 0.5, pick(0.34, 0.2), 4)],
  [note.end - 0.3, at(pick(1.3, 1.45), 0.5, pick(0.32, 0.2), 4)],
  [scan.start + 0.4, at(pick(1.0, 1.1), 0.5, 0.5, -4)],
  [M.scanRead, at(pick(1.1, 1.2), 0.5, 0.5, -4)],
  [M.scanReview + 0.5, at(pick(1.45, 1.55), 0.52, pick(0.5, 0.48), 4)],
  [M.scanAdded - 0.2, at(pick(1.45, 1.55), 0.52, pick(0.5, 0.48), 4)],
  [scan.end - 0.1, at(pick(1.3, 1.5), 0.5, pick(0.4, 0.34), -3)],
  [ahead.start + 0.6, at(pick(1.35, 1.5), 0.45, pick(0.35, 0.24), -3)],
  [ahead.end, at(pick(1.4, 1.55), 0.5, pick(0.42, 0.34), 4)],
  [M.flip - 0.35, at(pick(0.85, 0.95), 0.5, 0.5, 0)],
  [M.flip, at(pick(0.85, 0.95), 0.5, 0.5, 86)],
];
const LAPTOP_WHOLE = at(pick(0.8, 0.78), 0.5, 0.5, 0);
const laptopKeys = [
  [M.flip, { ...LAPTOP_WHOLE, scale: 0.6, ry: -86 }],
  [M.laptopIn - 0.4, LAPTOP_WHOLE],
  [turn.end - 0.2, { ...LAPTOP_WHOLE, scale: LAPTOP_WHOLE.scale * 1.04 }],
  [ask.start + 0.5, at(pick(1.15, 1.2), 0.5, 0.5, 0)],
  [both.start - 0.15, at(pick(1.2, 1.25), 0.5, 0.5, 0)],
  [both.start + 0.55, at(0.78, 0.5, 0.5, 0, pick(1400, 575), pick(500, 1090))],
  [both.end, at(0.8, 0.5, 0.5, 0, pick(1400, 575), pick(500, 1090))],
];
const phoneBoth = at(
  pick(0.6, 0.56),
  0.5,
  0.5,
  0,
  pick(1030, 235),
  pick(640, 1210),
);

/** What is on the phone's screen at `t`. */
function phoneShot(t) {
  if (t >= both.start - 0.5) return "phone-list";
  // The recording is cut from 0.9 s in: the shortcut is pressed, 4.50 typed.
  if (t < scan.start + 0.1)
    return frameOf("note", (t - M.phoneUp) * 1.12 + 0.05);
  if (t < M.scanRead) return "phone-idle";
  if (t < M.scanReview) return "phone-reading";
  if (t < M.scanAdded) return "phone-review";
  if (t < ahead.start) return "phone-list";
  return frameOf("ahead", (t - ahead.start) * 1.65 + 0.9);
}

// ── Render ──────────────────────────────────────────────────────────────────
function render(seconds) {
  const t = clamp(seconds, 0, DURATION - 1e-4);
  const fold = tween(t, M.merge, C.end.start + 0.1, ease.inCubic);

  // The counter: on screen from the first frame, the card taps, it is paid.
  {
    const size = pick(800, 760);
    const away = tween(t, M.phoneUp - 0.1, M.phoneUp + 0.55, ease.inOutCubic);
    show(kioskNode, 1 - away, {
      width: `${size}px`,
      height: `${size}px`,
      left: `${CX - size / 2}px`,
      top: `${pick(540, 960) - size / 2}px`,
      transform: `translateY(${-away * 160}px) scale(${lerp(1, 0.86, away) + t * 0.012})`,
    });
    const tap = tween(t, 0.1, M.paid - 0.05, ease.inOutCubic);
    const back = tween(t, M.paid + 0.2, M.paid + 0.7, ease.inOutCubic);
    kioskNode
      .querySelector(".card")
      .setAttribute(
        "transform",
        `translate(${lerp(110, 0, tap) + back * 90} ${lerp(150, 0, tap) + back * 110}) rotate(${lerp(14, 0, tap)} 700 520)`,
      );
    const paid = tween(t, M.paid, M.paid + 0.12);
    kioskNode.querySelector(".paid").setAttribute("opacity", paid);
    kioskNode.querySelector(".due").setAttribute("opacity", 1 - paid);
    kioskNode
      .querySelector(".steam")
      .setAttribute("transform", `translate(0 ${Math.sin(t * 2.4) * 6})`);
  }

  // The phone
  const bothIn = tween(t, both.start + 0.25, both.start + 0.95, ease.outQuart);
  const ringP = tween(t, both.start + 1.1, both.start + 1.45);
  if (t >= M.phoneUp - 0.05 && t < M.flip) {
    const up = tween(t, M.phoneUp - 0.05, M.phoneUp + 0.6, ease.outQuart);
    const pose = { ...poseAt(phoneKeys, t) };
    pose.y += (1 - up) * 700;
    place(phone, PHONE, pose, Math.min(1, up * 2));
    drawPhone(phoneShot(t));
  } else if (t >= both.start && fold < 1) {
    const pose = { ...phoneBoth };
    pose.y = lerp(pose.y, pick(400, 560), fold) + (1 - bothIn) * 500;
    pose.x = lerp(pose.x, W / 2, fold);
    pose.scale *= 1 - fold * 0.9;
    place(phone, PHONE, pose, bothIn * (1 - fold));
    drawPhone("phone-list");
    ring(phoneCtx, 0.03, 0.312, 0.94, 0.147, ringP);
  } else show(phone, 0);

  // The bill drops into the phone and the scan begins.
  {
    const inP = tween(t, scan.start + 0.1, scan.start + 0.5, ease.outBack);
    const drop = tween(t, M.scanRead - 0.3, M.scanRead + 0.12, ease.inCubic);
    const w = pick(400, 430);
    show(bill, Math.min(1, inP) * (1 - tween(drop, 0.75, 1)), {
      width: `${w}px`,
      left: `${CX - w / 2}px`,
      top: `${CY - w * 0.62}px`,
      transform: `translateY(${(1 - inP) * -260}px) rotate(${lerp(-7, 0, drop)}deg) scale(${lerp(1, 0.25, drop)})`,
    });
  }

  // The laptop: out of the phone's turn, then behind the windows, then whole.
  if (t >= M.flip && fold < 1) {
    const behind =
      tween(t, ask.start - 0.1, ask.start + 0.4) *
      (1 - tween(t, both.start - 0.1, both.start + 0.45));
    const pose = { ...poseAt(laptopKeys, t) };
    pose.y = lerp(pose.y, pick(400, 560), fold);
    pose.x = lerp(pose.x, W / 2, fold);
    pose.scale *= 1 - fold * 0.9;
    place(laptop, LAPTOP, pose, lerp(1, 0.3, behind) * (1 - fold), behind * 9);
    laptopCtx.drawImage(pictures["laptop-list"], 0, 0, LAPTOP.sw, LAPTOP.sh);
    ring(laptopCtx, 0.02, 0.464, 0.96, 0.07, ringP);
  } else show(laptop, 0);

  // Windows: each comes up from below and leaves upwards.
  for (const [node, scene] of [
    [askWin, ask],
    [localWin, C.local],
    [termWin, script],
  ]) {
    const inP = tween(t, scene.start, scene.start + 0.5, ease.outQuart);
    const out = tween(t, scene.end - 0.22, scene.end, ease.inCubic);
    const width = 980;
    const scale = lerp(
      0.97,
      1.03,
      (t - scene.start) / (scene.end - scene.start),
    );
    show(node, t >= scene.start && t < scene.end ? inP * (1 - out) : 0, {
      left: `${pick(1370, 540) - width / 2}px`,
      top: `${pick(540, 790)}px`,
      transformOrigin: pick("50% 50%", "50% 0"),
      transform: `translateY(calc(${pick("-50%", "0px")} + ${(1 - inP) * 240 - out * 120}px)) scale(${scale})`,
    });
  }
  typeInto(askWin.querySelector(".bubble"), PROMPTS.ask, t, [
    ask.start + 0.15,
    M.askAnswer - 0.2,
  ]);
  reveal(askWin, t, M.askAnswer, 0.8);
  typeInto(localWin.querySelector(".bubble"), PROMPTS.local, t, [
    C.local.start + 0.15,
    C.local.start + 0.6,
  ]);
  reveal(localWin, t, C.local.start + 0.65, 1.0);
  {
    const [from, to] = M.scriptKeys;
    const keys = Math.round(
      clamp((t - from) / (to - from)) * TERMINAL.command.length,
    );
    const caret = t < M.scriptReply ? "▋" : "";
    termWin.querySelector(".cmd").textContent =
      TERMINAL.command.slice(0, keys) + caret;
    termWin
      .querySelectorAll(".row")
      .forEach((row, i) =>
        set(row, { opacity: t >= M.scriptReply + i * 0.05 ? 1 : 0 }),
      );
  }

  // Words
  groups.forEach((group, i) => {
    const out = 1 - tween(t, group.end - 0.22, group.end, ease.inCubic);
    show(group.node, t >= group.start && t < group.end ? out : 0);
    const [plain, accent] = group.node.querySelectorAll("h1 span");
    // The film opens with its question already on screen.
    const from = i === 0 ? -1 : group.start + 0.05;
    rise(plain, t, from);
    rise(accent, t, i === 0 ? M.phoneUp + 0.15 : from + 0.2);
    const brand = group.node.querySelector(".brand");
    // It rises only once: from then on the next block takes it over in place.
    if (brand)
      set(brand, { opacity: i === 1 ? tween(t, from, from + 0.3) : 1 });
    group.node.querySelectorAll(".notes p").forEach((p, n) => {
      const scene = group.scenes[n];
      const last = n === group.scenes.length - 1;
      const inP = tween(t, scene.start + 0.35, scene.start + 0.65);
      const outP = last ? 0 : tween(t, scene.end - 0.05, scene.end + 0.2);
      show(p, inP * (1 - outP), {
        transform: `translateY(${(1 - inP) * 22 - outP * 16}px)`,
      });
    });
  });
  const band = document.getElementById("band");
  show(band, t >= note.start - 0.6 && t < M.merge ? 1 : 0);

  // End card
  {
    const s = C.end.start;
    show(end, t >= M.merge ? 1 : 0);
    const logoP = tween(t, M.merge + 0.2, s + 0.35, ease.outBack);
    set(end.querySelector(".logo-svg"), {
      opacity: clamp(logoP * 1.4),
      transform: `scale(${lerp(0.3, 1, logoP)})`,
    });
    rise(end.querySelector("h2"), t, s + 0.1);
    rise(end.querySelector(".a"), t, s + 0.3);
    rise(end.querySelector(".b"), t, s + 0.55);
    rise(end.querySelector(".badges"), t, s + 0.85);
    rise(end.querySelector(".action"), t, s + 1.1);
    show(black, tween(t, DURATION - 0.3, DURATION, ease.inCubic));
  }
}
function rise(node, t, from) {
  const p = tween(t, from, from + 0.38);
  set(node, { opacity: p, transform: `translateY(${(1 - p) * 34}px)` });
}
/** Types `text`; the rest keeps its room, so nothing below it moves. */
function typeInto(node, text, t, [from, to]) {
  const n = Math.round(clamp((t - from) / (to - from)) * text.length);
  node.innerHTML = `${text.slice(0, n)}<u>${text.slice(n)}</u>`;
}
function reveal(win, t, from, length) {
  const p = tween(t, from, from + length, ease.linear);
  set(win.querySelector(".crop"), {
    clipPath: `inset(0 0 ${(1 - p) * 100}% 0)`,
  });
}
function crop(win, key, [x, y, w, h]) {
  const canvas = win.querySelector(".crop");
  canvas.width = w * 2;
  canvas.height = h * 2;
  canvas
    .getContext("2d")
    .drawImage(pictures[key], x, y, w, h, 0, 0, w * 2, h * 2);
}

// ── Boot ────────────────────────────────────────────────────────────────────
async function boot() {
  const jobs = ["idle", "reading", "review", "list"].map((name) =>
    load(`phone-${name}`, `out/shots/phone-${name}.png`),
  );
  jobs.push(load("laptop-list", "out/shots/laptop-list.png"));
  jobs.push(
    load("answer", "../../search-demo/videos/clips/lm-studio-ask-spending.png"),
  );
  for (const [clip, { seconds, fps }] of Object.entries(CLIPS))
    for (let n = 1; n <= Math.round(seconds * fps); n++) {
      const name = `${clip}/${String(n).padStart(3, "0")}`;
      jobs.push(load(name, `out/clips/${name}.jpg`));
    }
  await Promise.all([...jobs, bill.decode()]);
  // The answer's first three columns; the tool calls of the import.
  crop(askWin, "answer", [50, 744, 690, 315]);
  crop(localWin, "local/001", [340, 36, 700, 390]);
  await document.fonts.ready;
  await Promise.all(
    ["800 90px 'Inter Tight'", "italic 90px 'Instrument Serif'"].map((f) =>
      document.fonts.load(f),
    ),
  );
  window.__render = render;
  render(0);
  window.__filmReady = true;
}
boot().catch((error) => {
  window.__filmError = String(error?.stack ?? error);
});
