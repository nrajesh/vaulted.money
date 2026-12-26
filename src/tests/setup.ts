import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";
import { beforeEach } from "vitest";
// Real translations in every test: without them `t` returns the raw default
// text and never fills in {{placeholders}}, which hides interpolation bugs.
import i18n from "@/i18n/config";
import { resources } from "@/i18n/resources";

/*
 * Reset jsdom's focus state before every test.
 *
 * Since jsdom 30.1 a focused element that is removed from the DOM (which is
 * what Testing Library's automatic cleanup does between tests) hands focus to
 * the Document itself. In jsdom 30.1.0 the next `element.focus()` then fired a
 * `blur` event on `window` — something real browsers never do for an in-page
 * focus move. Radix menus and selects treat a window blur as "the app lost
 * focus" and close immediately, so any test that opened a DropdownMenu after
 * an earlier test left focus on a now-removed element saw the menu never
 * open. jsdom 30.1.1 follows the spec and no longer fires that blur.
 *
 * Focusing and then blurring a throwaway button clears any stale focused
 * element, so every test starts from the same baseline whichever jsdom
 * version is installed and whatever ran before it.
 */
const resetDocumentFocus = () => {
  if (!document.hasFocus()) {
    return;
  }

  const activeElement = document.activeElement;
  if (activeElement instanceof HTMLElement && activeElement !== document.body) {
    activeElement.blur();
    return;
  }

  const focusSink = document.createElement("button");
  document.body.appendChild(focusSink);
  focusSink.focus();
  focusSink.blur();
  focusSink.remove();
};

// The app fetches a language when it is used; tests have them all at hand.
for (const [language, bundle] of Object.entries(resources)) {
  i18n.addResourceBundle(language, "translation", bundle.translation);
}

beforeEach(() => {
  resetDocumentFocus();
});
