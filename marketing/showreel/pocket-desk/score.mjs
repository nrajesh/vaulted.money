/**
 * The sound of "Pocket and desk", synthesised (nothing to license) on the
 * picture's clock: light plucks and soft drums for the phone, a held breath
 * while it turns into the laptop, then the full groove for the desktop.
 *
 *   renderScore() → [left, right] Float32Array at 48 kHz
 */
import { BAR, BEAT, C, DURATION, M, TERMINAL } from "./timeline.mjs";
import { random } from "../lib/motion.mjs";

const RATE = 48000;
const TAU = Math.PI * 2;
const hz = (note) => 440 * 2 ** ((note - 69) / 12);
// Dmaj9 – Bm7 – Gmaj7 – A6, one a bar.
const CHORDS = [
  [50, 57, 61, 64, 66],
  [47, 54, 57, 62, 66],
  [43, 50, 54, 59, 62],
  [45, 52, 57, 61, 66],
];

export function renderScore() {
  const n = Math.round(DURATION * RATE);
  const out = [new Float32Array(n), new Float32Array(n)];
  const next = random(20261231);
  const rand = () => next() * 2 - 1;

  /** Adds a voice: `sample(seconds since start)`, panned from -1 to 1. */
  const voice = (start, length, gain, pan, sample) => {
    const from = Math.max(0, Math.round(start * RATE));
    const to = Math.min(n, Math.round((start + length) * RATE));
    const angle = ((pan + 1) * Math.PI) / 4;
    for (let i = from; i < to; i++) {
      const v = sample((i - from) / RATE) * gain;
      out[0][i] += v * Math.cos(angle);
      out[1][i] += v * Math.sin(angle);
    }
  };
  const sine = (note, s) => Math.sin(TAU * hz(note) * s);
  const bell = (t, note, gain = 0.1, pan = 0) =>
    voice(
      t,
      2,
      gain,
      pan,
      (s) =>
        Math.exp(-s * 3) *
        (sine(note, s) + 0.3 * sine(note + 12, s) * Math.exp(-s * 6)),
    );
  const pluck = (t, note, gain, pan) =>
    voice(
      t,
      0.4,
      gain,
      pan,
      (s) =>
        Math.exp(-s * 10) *
        Math.min(1, s / 0.003) *
        (sine(note, s) + 0.35 * sine(note + 12, s) + 0.15 * sine(note + 19, s)),
    );
  const pad = (t, length, notes, gain) =>
    notes.forEach((note, i) =>
      voice(
        t,
        length + 0.5,
        gain,
        i * 0.4 - 0.8,
        (s) =>
          Math.min(1, s / 0.3) *
          Math.min(1, (length + 0.5 - s) / 0.5) *
          (sine(note, s) + 0.3 * sine(note + 0.04, s)),
      ),
    );
  const kick = (t, gain) =>
    voice(
      t,
      0.3,
      gain,
      0,
      (s) =>
        Math.exp(-s * 15) *
        Math.sin(TAU * (50 * s + 3 * (1 - Math.exp(-s * 35)))),
    );
  const hat = (t, gain) =>
    voice(t, 0.04, gain, 0.3, (s) => Math.exp(-s * 180) * rand());
  const clap = (t, gain) =>
    voice(t, 0.16, gain, -0.1, (s) => Math.exp(-s * 36) * rand());
  const bass = (t, note) =>
    voice(
      t,
      BEAT * 0.45,
      0.2,
      0,
      (s) =>
        Math.min(1, s / 0.01) *
        Math.exp(-s * 5) *
        (sine(note, s) + 0.35 * sine(note + 12, s)),
    );
  const swell = (t, length, gain) =>
    voice(t, length, gain, 0, (s) => (s / length) ** 2.5 * rand() * 0.6);
  const click = (t) =>
    voice(
      t,
      0.1,
      0.15,
      0.1,
      (s) => Math.exp(-s * 55) * Math.sin(TAU * 1250 * s),
    );
  const tick = (t) =>
    voice(t, 0.05, 0.08, 0.15, (s) => Math.exp(-s * 160) * rand());

  // The groove, bar by bar. It rests while the phone turns into the laptop.
  const resting = (t) => t >= C.turn.start - 0.01 && t < C.ask.start - 0.01;
  for (let bar = 0, t = 0; t < DURATION - 0.1; bar++, t += BAR)
    pad(t, BAR, CHORDS[bar % 4], 0.016);
  for (let step = 0; step * (BEAT / 2) < C.end.start - 0.01; step++) {
    const t = (step * BEAT) / 2;
    const chord = CHORDS[Math.floor(t / BAR + 1e-6) % 4];
    const desk = t >= C.ask.start - 0.01 && t < C.both.start - 0.01;
    pluck(
      t,
      chord[1 + (step % 4)] + 12,
      resting(t) ? 0.03 : 0.07,
      step % 2 ? 0.5 : -0.5,
    );
    if (resting(t) || t < M.phoneUp - 0.01) continue;
    if (step % 2 === 0) kick(t, desk ? 0.36 : 0.24);
    else hat(t, desk ? 0.06 : 0.035);
    if (step % 4 === 2) clap(t, desk ? 0.12 : 0.06);
    if (desk || step % 4 === 0) bass(t, chord[0] - 12);
    if (desk) pluck(t + BEAT / 4, chord[1 + ((step + 2) % 4)] + 24, 0.03, 0);
  }

  // What the hand and the devices do.
  bell(M.paid, 86, 0.12);
  bell(M.paid + 0.09, 90, 0.12);
  swell(M.phoneUp - 0.35, 0.6, 0.1);
  for (const at of [1.0, 1.45, 1.9, 2.35]) tick(M.phoneUp + at);
  click(C.note.end - 0.75);
  swell(M.scanRead - 0.3, 0.45, 0.1);
  bell(M.scanReview, 81, 0.09, 0.3);
  click(M.scanAdded);
  bell(M.scanAdded + 0.06, 85, 0.09, -0.3);
  swell(M.flip - 0.8, 1.0, 0.16);
  bell(M.laptopIn, 74, 0.13);
  swell(C.ask.start - 0.6, 0.6, 0.2);
  for (const scene of [C.ask, C.local, C.script, C.both]) {
    swell(scene.start - 0.12, 0.34, 0.08);
    bell(
      scene.start,
      78 + 3 * [C.ask, C.local, C.script, C.both].indexOf(scene),
      0.08,
      0.3,
    );
  }
  const keys = TERMINAL.command.length;
  for (let i = 0; i < keys; i++) tick(lerpKeys(i / keys));
  click(M.scriptReply);

  // End card: an impact and the opening chord, let ring.
  swell(M.merge - 0.2, 0.55, 0.16);
  voice(
    C.end.start,
    2.2,
    0.4,
    0,
    (s) => Math.exp(-s * 3) * Math.sin(TAU * 43 * s),
  );
  [74, 78, 81, 85].forEach((note, i) =>
    bell(C.end.start + i * 0.07, note, 0.1, i * 0.5 - 0.8),
  );

  // Fade with the picture; keep the peaks in range.
  const fade = Math.round(0.5 * RATE);
  let peak = 1e-6;
  for (const side of out) {
    for (let i = 0; i < fade; i++) side[n - 1 - i] *= i / fade;
    for (const v of side) peak = Math.max(peak, Math.abs(v));
  }
  for (const side of out) for (let i = 0; i < n; i++) side[i] *= 0.85 / peak;
  return out;
}
const lerpKeys = (p) =>
  M.scriptKeys[0] + (M.scriptKeys[1] - M.scriptKeys[0]) * p;
