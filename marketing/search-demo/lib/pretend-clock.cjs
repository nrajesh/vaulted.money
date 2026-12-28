/**
 * The pretend date every video shares with the store pictures
 * (../../shared/pretend.json), so they never date each other.
 *
 * The clock is moved, not stopped: it starts at the pretend moment when a
 * take starts and runs on, so sync and "saved just now" behave as they would.
 * Loaded with `node --require` (PRETEND_OFFSET set), it moves that program's
 * clock too, e.g. the command line tool's.
 */
const pretend = require("../../shared/pretend.json");

/** Self-contained: also runs inside the filmed page and the desktop app. */
const moveClock = (offset) => {
  const Real = Date;
  if (Real.pretend) return;
  const now = () => Real.now() + offset;
  globalThis.Date = new Proxy(Real, {
    construct: (target, args, self) =>
      Reflect.construct(target, args.length ? args : [now()], self),
    apply: () => new Real(now()).toString(),
    get: (target, key) =>
      key === "now" ? now : key === "pretend" ? true : Reflect.get(target, key),
  });
};
/**
 * Holds the clock at the pretend moment, and every random number at the one
 * the store pictures get when they press "Generate data" (`demoRandom`), so
 * the demo ledgers come out with the same figures. `thaw` lets both run on.
 */
const freeze = ([now, random]) => {
  const Running = Date;
  const roll = Math.random;
  const at = new Running(now).getTime();
  Math.random = () => random;
  globalThis.Date = new Proxy(Running, {
    construct: (target, args, self) =>
      Reflect.construct(target, args.length ? args : [at], self),
    get: (target, key) => (key === "now" ? () => at : Reflect.get(target, key)),
  });
  globalThis.thawClock = () => {
    globalThis.Date = Running;
    Math.random = roll;
  };
};
const thaw = () => globalThis.thawClock?.();
const offset = process.env.PRETEND_OFFSET
  ? Number(process.env.PRETEND_OFFSET)
  : new Date(pretend.now).getTime() - Date.now();
if (process.env.PRETEND_OFFSET) moveClock(offset);

/** The pretend day, `back` days earlier. */
const day = (back = 0) => {
  const d = new Date(pretend.now);
  d.setDate(d.getDate() - back);
  return d;
};
/** For a child program: the date for Python, the moved clock for Node. */
const env = {
  PRETEND_NOW: pretend.now,
  PRETEND_OFFSET: String(offset),
  NODE_OPTIONS: `--require "${__filename}"`,
};
const demoMoment = [pretend.now, pretend.demoRandom];
module.exports = { moveClock, offset, day, env, freeze, thaw, demoMoment };
