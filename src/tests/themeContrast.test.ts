import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/*
 * One measured contrast standard for both themes (WCAG 2.2): 4.5:1 for text,
 * 3:1 for the outlines and marks that show where a control is (1.4.11). The
 * colours are read from globals.css, so a new value that fails stops the build.
 */
const css = readFileSync("src/globals.css", "utf8");

const tokens = (selector: string) => {
  const start = css.indexOf(`\n  ${selector} {`);
  const block = css.slice(start, css.indexOf("\n  }", start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([\d.]+) ([\d.]+)% ([\d.]+)%/g)].map(
      ([, name, h, s, l]) => [name, [+h, +s / 100, +l / 100] as const],
    ),
  );
};

const luminance = ([h, s, l]: readonly [number, number, number]) => {
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const c =
      l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
};

const TEXT = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "popover"],
  ["destructive-foreground", "destructive"],
  ["destructive-text", "background"],
  ["destructive-text", "card"],
  ["sidebar-foreground", "sidebar-background"],
  ["sidebar-label", "sidebar-background"],
  ["brand-accent-text", "background"],
];

const OUTLINES = [
  ["input", "background"],
  ["input", "card"],
  ["input", "popover"],
  ["ring", "background"],
  ["table-rule", "background"],
];

describe.each([":root", ".dark"])("contrast in %s", (selector) => {
  const theme = { ...tokens(":root"), ...tokens(selector) };
  const ratio = (a: string, b: string) => {
    const [high, low] = [luminance(theme[a]), luminance(theme[b])].sort(
      (x, y) => y - x,
    );
    return (high + 0.05) / (low + 0.05);
  };

  it.each(TEXT)("text %s on %s reaches 4.5:1", (front, back) => {
    expect(ratio(front, back)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(OUTLINES)("outline %s against %s reaches 3:1", (front, back) => {
    expect(ratio(front, back)).toBeGreaterThanOrEqual(3);
  });
});
