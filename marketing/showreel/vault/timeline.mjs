/**
 * The clock and the words of the Vaulted Money film.
 *
 * 22 bars at 108 BPM = 49 s. The camera sits close on a device while it shows
 * one thing, then the device flips over into the next: five devices, six
 * features (the laptop shows two). The iPhone Duo starts folded and opens.
 * At the end the camera pulls back once to show them all, and they fold into
 * the logo.
 * Picture (film.mjs) and sound (score.mjs) both read from here.
 */
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const FPS = 30;
export const BPM = 108;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const DUO_OPEN_SECONDS = 1.1;

/** The slogan, the same wherever the name appears, and the badges under it. */
export const TAGLINE = "Secure, private money tracker";
export const BADGES = ["Privacy-first", "Data-local", "Open-sourced"];

/**
 * The feature beats, in order: which device shows what, under which words.
 * `*accent*` marks the serif words. Headlines are short enough to sit on one
 * or two even lines; none leaves a single word alone on a line.
 */
const ALL_FEATURES = [
  {
    id: "ask",
    device: "iphone",
    label: "iPhone",
    bars: 3,
    headline: "Ask it like *you'd say it.*",
    note: "No AI. No cloud.",
  },
  {
    id: "bills",
    device: "android",
    label: "Android",
    bars: 2,
    headline: "Every subscription, *before it bills.*",
    note: "And what your balance will be.",
  },
  {
    id: "month",
    device: "ipad",
    label: "iPad",
    bars: 2,
    headline: "Your month, *at a glance.*",
  },
  {
    id: "flow",
    device: "duo",
    label: "iPhone Duo",
    bars: 3,
    headline: "Open it up. *Follow the flow.*",
  },
  {
    id: "charts",
    device: "desktop",
    label: "Mac · Windows · Linux",
    bars: 2,
    headline: "One month, *three ways.*",
    flipOut: false,
  },
  {
    id: "ai",
    device: "desktop",
    label: "Mac · Windows · Linux",
    bars: 2,
    headline: "AI, only *when you say so.*",
    flipIn: false,
  },
];

/**
 * The same film for one store. Google Play may show nothing from Apple and
 * the Microsoft Store nothing that is not Windows, so those cuts use only
 * their own devices (`FILM_CUT=android` or `windows`; capture.mjs, film.mjs
 * and render.mjs all read it).
 */
export const CUT =
  (globalThis.location
    ? new URLSearchParams(location.search).get("cut")
    : globalThis.process?.env.FILM_CUT) || "all";
const CUTS = {
  all: { devices: {}, changes: {}, copy: {} },
  android: {
    devices: {
      ask: ["android", "Phone"],
      bills: ["android", "Phone"],
      month: ["tablet", "Tablet"],
      flow: ["tabletWide", "Tablet"],
      charts: ["tabletWide", "Tablet"],
      ai: ["tabletWide", "Tablet"],
    },
    changes: { flow: { headline: "Turn it round. *Follow the flow.*" } },
    copy: { everywhere: "Yours alone, on *phone and tablet.*" },
  },
  windows: {
    devices: Object.fromEntries(
      ["ask", "bills", "month", "flow", "charts", "ai"].map((id) => [
        id,
        ["windows", "Windows"],
      ]),
    ),
    changes: { flow: { headline: "Follow *the flow.*" } },
    copy: { everywhere: "Yours alone, on *your PC.*" },
  },
};
if (!CUTS[CUT]) throw new Error(`Unknown film cut "${CUT}"`);
export const FEATURES = ALL_FEATURES.map((feature) => {
  const [device, label] = CUTS[CUT].devices[feature.id] ?? [];
  return {
    ...feature,
    ...(device ? { device, label } : {}),
    ...CUTS[CUT].changes[feature.id],
  };
});

export const COPY = {
  worry: "Money on your *mind?*",
  everywhere: "Yours alone, on *every device.*",
  proof: ["No sign-up", "No cloud", "AI off until you switch it on"],
  action: "Try the demo at vaulted.money",
  ...CUTS[CUT].copy,
};

// No three beats of the same length in a row.
const LENGTHS = [
  ["worry", 1],
  ["turn", 1],
  ...FEATURES.map((f) => [f.id, f.bars]),
  ["everywhere", 3],
  ["end", 3],
];
let at = 0;
export const CHAPTERS = Object.fromEntries(
  LENGTHS.map(([id, bars]) => {
    const c = { id, start: at, end: at + bars * BAR };
    at += bars * BAR;
    return [id, c];
  }),
);
export const DURATION = at;

/** How long a device takes to flip away, and the next to flip in. */
export const FLIP = 0.28;

/** Typing: when each key of a query of `length` lands, and what follows. */
export function moments(queryLength) {
  const ask = CHAPTERS.ask.start;
  const from = ask + 0.45;
  const to = ask + 2.3;
  return {
    askKeys: Array.from(
      { length: queryLength },
      (_, i) => from + ((to - from) * i) / (queryLength - 1),
    ),
    askUnderstood: ask + 2.45,
    askApply: ask + 3.9,
    askResult: ask + 4.1,
    // The schedule gives way to the balances it will leave.
    billsAhead: CHAPTERS.bills.start + 2.1,
    // The Duo starts folded, then opens out.
    unfold: CHAPTERS.flow.start + 1.7,
    // The laptop flips through line, bars and ring.
    chartBars: CHAPTERS.charts.start + 1.5,
    chartRing: CHAPTERS.charts.start + 2.9,
    // AI is off; then the switch goes on.
    aiOn: CHAPTERS.ai.start + 1.8,
    // The devices fold into the logo this long before the end card.
    merge: CHAPTERS.end.start - 0.9,
  };
}
