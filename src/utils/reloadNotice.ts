import { showSuccess } from "./toast";

const KEY = "notices_after_reload";

/** Keeps messages that a page reload would otherwise wipe off the screen. */
export const keepNoticesForReload = (messages: string[]) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(messages));
  } catch {
    // Storage can be unavailable; the messages are only informative.
  }
};

/** Shows the kept messages, once. */
export const showKeptNotices = () => {
  try {
    const kept = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (kept)
      (JSON.parse(kept) as string[]).forEach((message) => showSuccess(message));
  } catch {
    // As above.
  }
};
