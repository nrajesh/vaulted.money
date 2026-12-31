/**
 * The clock and the words of "Pocket and desk": 13 bars at 104 BPM = 30 s.
 * Phone scenes first, then the phone turns into a laptop, then both.
 * Picture (film.mjs) and sound (score.mjs) both read from here.
 */
export const SHAPES = {
  wide: { width: 1920, height: 1080 },
  tall: { width: 1080, height: 1920 },
};
/**
 * Where words may stand in the vertical cut: the Shorts player draws its own
 * buttons and text over the rest.
 */
export const TALL_SAFE = { left: 48, right: 888, top: 288, bottom: 1248 };
export const FPS = 30;
export const BPM = 104;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;

/** The house end card: the same words as the main film's (a test checks). */
export const TAGLINE = "Secure, private money tracker";
export const BADGES = ["Privacy-first", "Data-local", "Open-sourced"];
export const ACTION = "Try the demo at vaulted.money";

/** `*accent*` marks the serif words. Lengths are in beats and add up to 52. */
const SCENES = [
  { id: "hook", beats: 4, headline: "Just paid? *Noted.*" },
  { id: "note", beats: 6, headline: "Just paid? *Noted.*" },
  {
    id: "scan",
    beats: 6,
    label: "Phone",
    headline: "Your phone, *for every day.*",
    note: "Bills, read on your device.",
  },
  {
    id: "ahead",
    beats: 5,
    label: "Phone",
    headline: "Your phone, *for every day.*",
    note: "Next month, before it happens.",
  },
  { id: "turn", beats: 4, headline: "Got a *bigger idea?*" },
  {
    id: "ask",
    beats: 6,
    label: "Desktop app",
    headline: "Your desktop, *for the big ideas.*",
    note: "Ask your own AI agent.",
  },
  {
    id: "local",
    beats: 5,
    label: "Desktop app",
    headline: "Your desktop, *for the big ideas.*",
    note: "Import old records with AI on your own computer.",
  },
  {
    id: "script",
    beats: 5,
    label: "Desktop app",
    headline: "Your desktop, *for the big ideas.*",
    note: "Or script it yourself.",
  },
  {
    id: "both",
    beats: 4,
    headline: "Same books. *Pick your moment.*",
    note: "Sync through a folder you choose.",
  },
  { id: "end", beats: 7, headline: "" },
];
let at = 0;
export const CHAPTERS = SCENES.map((scene) => {
  const start = at;
  at += scene.beats * BEAT;
  return { ...scene, start, end: at };
});
export const DURATION = at;
export const C = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));

/** Pieces of the recordings in ../../search-demo/videos/clips (seconds). */
export const CLIPS = {
  note: { file: "note-iphone.mp4", from: 0.9, seconds: 5.0, fps: 30 },
  ahead: { file: "ahead.mp4", from: 1.4, seconds: 5.0, fps: 30 },
  local: { file: "lm-studio-import.mp4", from: 9.03, seconds: 0.1, fps: 10 },
};

/** Moments inside the scenes that both picture and sound follow. */
export const M = {
  // The card taps the reader; the phone comes up before second three.
  paid: BEAT * 1.6,
  phoneUp: BEAT * 2.6,
  scanRead: C.scan.start + BEAT * 1.4,
  scanReview: C.scan.start + BEAT * 2.4,
  scanAdded: C.scan.start + BEAT * 4.6,
  // The phone is edge-on, and the laptop takes its place.
  flip: C.turn.start + BEAT * 1.4,
  laptopIn: C.turn.start + BEAT * 2.6,
  askAnswer: C.ask.start + BEAT * 1.6,
  scriptKeys: [C.script.start + BEAT * 0.4, C.script.start + BEAT * 1.9],
  scriptReply: C.script.start + BEAT * 2.2,
  merge: C.end.start - 0.35,
};

/** Two real prompts from the LM Studio pictures, word for word. */
export const PROMPTS = {
  ask: "Where did my money go in December 2026 in Home Budget? Show the top five categories in a table.",
  local: "Open transactions in the ledger and import transactions.csv",
};

/**
 * What the terminal types, and the real reply to it on the film's demo data
 * (copied from ../../search-demo/final/vaulted-money-terminal.mp4), shortened:
 * the Type column and a closed student account are left out.
 */
export const TERMINAL = {
  command: "vaulted accounts",
  reply: [
    ["Account", "Balance", ""],
    ["Brokerage (USD)", "24429.14", "USD"],
    ["Cash Wallet", "1392.75", "EUR"],
    ["Joint Checking", "41362.24", "EUR"],
    ["Rewards Credit Card", "-1035.45", "EUR"],
    ["Savings", "30552.32", "EUR"],
    ["UK Account (GBP)", "2724.84", "GBP"],
  ],
};
