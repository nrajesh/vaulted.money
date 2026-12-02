/**
 * Decides where the app window may go.
 *
 * The window's preload gives every page it shows `window.electron`, which
 * can read the Local API token and write files. So the window must only ever
 * show the app itself: any other page (a link, a dropped URL, a redirect) is
 * kept out, and web links open in the user's browser instead.
 */

/**
 * True when `url` is the app's own page: the same file as `appEntryUrl` (the
 * hash route and query may differ), or, in development, the same origin as
 * the dev server.
 */
export function isAppUrl(url: string, appEntryUrl: string): boolean {
  let target: URL;
  let entry: URL;
  try {
    target = new URL(url);
    entry = new URL(appEntryUrl);
  } catch {
    return false;
  }
  if (entry.protocol === "file:") {
    return target.protocol === "file:" && target.pathname === entry.pathname;
  }
  return target.origin === entry.origin;
}

/**
 * The address to hand to the user's browser, or null to drop it. Only web
 * and mail links leave the app; file, custom-scheme and javascript: URLs
 * could start programs or reach local files, so they are never opened.
 */
export function externalUrlToOpen(url: string): string | null {
  try {
    const parsed = new URL(url);
    return ["https:", "http:", "mailto:"].includes(parsed.protocol)
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}
