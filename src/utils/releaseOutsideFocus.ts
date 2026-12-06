/**
 * Opening a menu or a select with the mouse leaves focus where it was (Radix keeps the
 * trigger from taking it). The open menu then marks the rest of the page
 * aria-hidden for a moment before it moves focus into itself, so a field that
 * still had focus (the search box, say) ended up hidden while focused, and
 * Chrome logged "Blocked aria-hidden on an element because its descendant
 * retained focus". Let go of that focus first. Closing the menu returns focus
 * to the trigger as before.
 */
export const releaseOutsideFocus = (trigger: HTMLElement) => {
  const focused = document.activeElement;
  if (
    focused instanceof HTMLElement &&
    focused !== document.body &&
    !trigger.contains(focused)
  ) {
    focused.blur();
  }
};
