/**
 * Drives the app through the App Store preview's story so the simulator can
 * record it (marketing/app-preview/record.mjs). Loaded only in a build made
 * with VITE_PREVIEW_AUTOPLAY=1 (see main.tsx); store builds never contain it.
 *
 * The story: Overview → a plain-English search applied to the list →
 * Budgets, tapping one through to its transactions → Calendar → AI switched
 * on and its setup. Each `scene` step tells the recorder where a chapter
 * starts, so compose.mjs can lay a chapter card over the cut. When the story
 * finishes it sets the page title to "preview:done", which tells the
 * recorder to stop.
 */

export type PreviewStep =
  | { do: "goto"; path: string }
  | { do: "click"; role: string; name: string }
  | { do: "type"; text: string }
  /** Types whole phrases at once, like iPhone word suggestions. */
  | { do: "typeWords"; words: string[]; gapMs: number }
  | { do: "wait"; ms: number }
  | { do: "scene" }
  /** Scrolls the first money-in row of the calendar's day list to centre. */
  | { do: "revealIncome" };

export interface PreviewApi {
  navigate(path: string): void;
  click(role: string, name: string): Promise<void>;
  type(text: string, instant?: boolean): Promise<void>;
  wait(ms: number): Promise<void>;
  /** Scrolls the day list's first income row to the middle of the screen. */
  revealIncome?(): Promise<void>;
}

/**
 * About 25 seconds of story, which with the opening and closing brand cards
 * stays under Apple's 30-second limit for app previews. The first scene has
 * no chapter card: the opening brand card covers it.
 */
export const PREVIEW_STORY: PreviewStep[] = [
  { do: "scene" },
  { do: "goto", path: "/dashboard" },
  { do: "wait", ms: 2400 },
  { do: "scene" },
  { do: "goto", path: "/transactions" },
  // Each chapter card stays up ~1.6 s at the start of its scene.
  { do: "wait", ms: 1700 },
  { do: "click", role: "combobox", name: "" },
  // Whole phrases, so the suggestions never show a half-typed word such as
  // "last" or "over" as a text filter.
  {
    do: "typeWords",
    words: ["groceries ", "in checking ", "last month ", "over 25"],
    gapMs: 300,
  },
  { do: "wait", ms: 600 },
  { do: "click", role: "option", name: "Apply all…" },
  { do: "wait", ms: 300 },
  { do: "click", role: "button", name: "Done" },
  { do: "wait", ms: 700 },
  { do: "scene" },
  // Clear the search under the chapter card, so its filters do not show up
  // on the budget's transactions.
  { do: "click", role: "button", name: "Filters…" },
  { do: "click", role: "button", name: "Reset filters" },
  { do: "click", role: "button", name: "Done" },
  { do: "goto", path: "/budgets" },
  { do: "wait", ms: 2000 },
  // The first budget with spending: the order depends on the demo data,
  // and an unused budget would open an empty list.
  { do: "click", role: "budget", name: "" },
  { do: "wait", ms: 1200 },
  { do: "scene" },
  { do: "goto", path: "/calendar" },
  { do: "wait", ms: 1700 },
  // A day with income, spending and a scheduled bill, then its list.
  { do: "click", role: "calendarDay", name: "" },
  { do: "wait", ms: 500 },
  // Bring the day's salary into the middle, so money in, money out and the
  // scheduled bill all show whatever order the demo data gives them.
  { do: "revealIncome" },
  { do: "wait", ms: 1300 },
  { do: "scene" },
  { do: "goto", path: "/ai-providers" },
  { do: "wait", ms: 1700 },
  { do: "click", role: "button", name: "Turn on AI" },
  { do: "wait", ms: 800 },
  { do: "click", role: "button", name: "Add AI provider" },
  { do: "wait", ms: 1200 },
];

export async function runPreviewStory(
  steps: PreviewStep[],
  api: PreviewApi,
): Promise<void> {
  for (const step of steps) {
    if (step.do === "goto") api.navigate(step.path);
    else if (step.do === "click") await api.click(step.role, step.name);
    else if (step.do === "type") await api.type(step.text);
    else if (step.do === "typeWords")
      for (const word of step.words) {
        await api.type(word, true);
        await api.wait(step.gapMs);
      }
    else if (step.do === "scene") mark("scene");
    else if (step.do === "revealIncome") await api.revealIncome?.();
    else await api.wait(step.ms);
  }
  document.title = "preview:done";
  mark("done");
}

/**
 * Tells the recorder (marketing/app-preview/record.mjs) where the story
 * starts and ends, so it can trim the video. The recorder bakes its address
 * into the preview build; nothing is sent in any other build.
 */
function mark(event: "start" | "scene" | "done") {
  const url = import.meta.env.VITE_PREVIEW_MARK_URL;
  if (url) void fetch(`${url}/${event}`, { method: "POST" }).catch(() => {});
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Finds a visible element by role and accessible name (or text). A name
 * ending in "…" matches by its start ("Apply all…" finds "Apply all 4").
 * Roles: "combobox", "option" (a search suggestion), "title" (a tappable
 * card title), "budget" (a budget's title, only on a budget with spending),
 * "calendarDay" (see findRichDay), otherwise a button.
 */
const SELECTORS: Record<string, string> = {
  combobox: '[role="combobox"], input[cmdk-input]',
  option: "[cmdk-item]",
  title: ".cursor-pointer",
};
/** A budget card has spending when its "Spent" figure is not zero. */
const hasSpending = (title: HTMLElement) => {
  const card = title.closest<HTMLElement>("[class*='rounded']");
  const spent = card?.textContent?.match(/Spent:\s*[^\d]*([\d.,]+)/);
  return !!spent && Number(spent[1].replace(/[^\d]/g, "")) > 0;
};

/**
 * The calendar day that shows the most: one with a scheduled bill (the blue
 * dot), money coming in (green) and several transactions, so its list has
 * income, spending and a scheduled payment.
 */
const findRichDay = (): HTMLElement | null => {
  // The scheduled dot is the day button's decorative round child (it lost
  // its title when the days became named buttons).
  const days = Array.from(
    document.querySelectorAll<HTMLElement>(
      'button[aria-pressed] > .rounded-full[aria-hidden="true"]',
    ),
  )
    .map((dot) => dot.parentElement)
    .filter((day): day is HTMLElement => !!day && day.offsetParent !== null);
  const count = (day: HTMLElement) =>
    Number(day.querySelector("span")?.textContent ?? 0);
  const income = days.filter((day) => day.className.includes("bg-green"));
  const pool = income.length ? income : days;
  return pool.sort((a, b) => count(b) - count(a))[0] ?? null;
};

const find = (role: string, name: string): HTMLElement | null => {
  if (role === "calendarDay") return findRichDay();
  const selector = SELECTORS[role === "budget" ? "title" : role] ?? "button";
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(selector),
  ).filter(
    (el) => el.offsetParent !== null && (role !== "budget" || hasSpending(el)),
  );
  if (!name) return candidates[0] ?? null;
  const prefix = name.endsWith("…") ? name.slice(0, -1) : null;
  const matches = (text: string | null | undefined) =>
    text != null && (prefix ? text.startsWith(prefix) : text === name);
  return (
    candidates.find(
      (el) =>
        matches(el.getAttribute("aria-label")) ||
        matches(el.textContent?.trim()),
    ) ?? null
  );
};

/**
 * Shows where the story taps: a soft ring that grows and fades over the
 * element, like a finger press, so viewers see what was pressed.
 */
async function showTouch(el: HTMLElement): Promise<void> {
  // Centre the target, so a sticky top bar can never hide the press.
  el.scrollIntoView({ block: "center", inline: "nearest" });
  await sleep(60);
  const box = el.getBoundingClientRect();
  if (!box.width) return;
  // With the iOS keyboard open the visual viewport is shifted inside the
  // layout viewport that `position: fixed` uses; add the shift so the ring
  // lands on the element.
  const shiftX = window.visualViewport?.offsetLeft ?? 0;
  const shiftY = window.visualViewport?.offsetTop ?? 0;
  const ring = document.createElement("div");
  const size = 64;
  Object.assign(ring.style, {
    position: "fixed",
    left: `${box.left + shiftX + box.width / 2 - size / 2}px`,
    top: `${box.top + shiftY + box.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "50%",
    background: "rgba(255,255,255,0.35)",
    border: "3px solid rgba(255,255,255,0.85)",
    boxShadow: "0 0 18px rgba(127,227,216,0.7)",
    pointerEvents: "none",
    zIndex: "2147483647",
  });
  document.body.append(ring);
  ring.animate(
    [
      { transform: "scale(0.4)", opacity: 0 },
      { transform: "scale(1)", opacity: 1, offset: 0.35 },
      { transform: "scale(1.5)", opacity: 0 },
    ],
    { duration: 650, easing: "ease-out" },
  ).onfinish = () => ring.remove();
  // Press after the ring has landed, as a finger would.
  await sleep(260);
}

/** The real driver used in the preview build. */
export const domApi: PreviewApi = {
  navigate(path) {
    // The installed apps use hash routing.
    window.location.hash = `#${path}`;
  },
  async click(role, name) {
    for (let i = 0; i < 20; i++) {
      const el = find(role, name);
      if (el) {
        await showTouch(el);
        el.click();
        el.focus();
        return;
      }
      await sleep(150);
    }
  },
  async type(text, instant = false) {
    const input = document.activeElement as HTMLInputElement | null;
    if (!input || !("value" in input)) return;
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set;
    for (const chunk of instant ? [text] : Array.from(text)) {
      setValue?.call(input, input.value + chunk);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      if (!instant) await sleep(55);
    }
  },
  async revealIncome() {
    // Income amounts in the day list are green (see DailyTransactions).
    const income = Array.from(
      document.querySelectorAll<HTMLElement>("[class*='text-green-700']"),
    ).find((el) => el.offsetParent !== null && /\d/.test(el.textContent ?? ""));
    income?.scrollIntoView({ block: "center", behavior: "smooth" });
    await sleep(500);
  },
  wait: sleep,
};

/**
 * Runs the app's clock from `now`. Until the returned function is called the
 * clock stands still and every random number is `random`, so the demo data
 * gets the date and figures of every other picture and film
 * (marketing/shared/pretend.json, handed over by the recorder).
 */
export function pretendNow(now: string | undefined, random: number) {
  if (!now) return () => {};
  const RealDate = Date;
  const realRandom = Math.random;
  const start = new RealDate(now).getTime();
  let runningSince: number | null = null;
  const time = () =>
    start + (runningSince === null ? 0 : RealDate.now() - runningSince);
  window.Date = new Proxy(RealDate, {
    construct: (target, args, newTarget) =>
      Reflect.construct(target, args.length ? args : [time()], newTarget),
    apply: (target) => new target(time()).toString(),
    get: (target, key) =>
      key === "now" ? time : (Reflect.get(target, key) as unknown),
  });
  Math.random = () => random;
  return () => {
    runningSince = RealDate.now();
    Math.random = realRandom;
  };
}

/**
 * The demo ledger has payments whose day passed, asked about at the top of
 * Transactions. Skips them before the recording starts, so the box does not
 * cover the list. The first press opens a question, the second answers it.
 */
async function skipMissedPayments(): Promise<void> {
  domApi.navigate("/transactions");
  await domApi.click("button", "Skip all");
  await sleep(600);
  Array.from(
    document.querySelectorAll<HTMLElement>(
      '[role="alertdialog"] button, [role="dialog"] button',
    ),
  )
    .find((button) => button.textContent?.trim() === "Skip all")
    ?.click();
  // Until the message with Undo has gone.
  await sleep(9000);
}

/** Makes the demo data, opens "Home Budget", then plays the story. */
export async function startPreviewAutoplay(): Promise<void> {
  const letTimeRun = pretendNow(
    import.meta.env.VITE_PREVIEW_NOW,
    Number(import.meta.env.VITE_PREVIEW_RANDOM),
  );
  await sleep(1500);
  domApi.navigate("/ledgers?demo=1");
  await domApi.click("button", "Generate data");
  for (let i = 0; i < 100; i++) {
    const ledger = Array.from(document.querySelectorAll("h2")).find(
      (h) => h.textContent?.trim() === "Home Budget",
    );
    if (ledger) {
      await sleep(1500);
      letTimeRun();
      (ledger as HTMLElement).click();
      break;
    }
    await sleep(200);
  }
  await sleep(2000);
  await skipMissedPayments();
  mark("start");
  await runPreviewStory(PREVIEW_STORY, domApi);
}
