import { useEffect, useState } from "react";

/**
 * How much of the page's bottom lies behind the on-screen keyboard. An
 * iPhone's keyboard covers the page without making it shorter; where the
 * keyboard shortens the page instead (Android), this stays 0.
 */
export const hiddenByKeyboard = () => {
  const viewport = window.visualViewport;
  // Zoomed in, the visible part is smaller without any keyboard.
  if (!viewport || viewport.scale > 1.01) return 0;
  return Math.max(
    0,
    Math.round(window.innerHeight - viewport.offsetTop - viewport.height),
  );
};

export function useKeyboardHeight() {
  const [height, setHeight] = useState(hiddenByKeyboard);
  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => setHeight(hiddenByKeyboard());
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
    };
  }, []);
  return height;
}
