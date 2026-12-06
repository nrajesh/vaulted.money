import { describe, expect, it } from "vitest";
import { SERIES_COLORS } from "./seriesColors";

const channel = (value: number) => {
  const unit = value / 255;
  return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
};
const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};
/** Straight-line distance in RGB: a rough but honest "can you tell them apart". */
const distance = (a: string, b: string) => {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  return Math.hypot(ar - br, ag - bg, ab - bb);
};

describe("chart series colours", () => {
  it.each(SERIES_COLORS)(
    "%s is visible on the light and the dark page",
    (c) => {
      expect(contrast(c, "#ffffff")).toBeGreaterThanOrEqual(3);
      expect(contrast(c, "#020817")).toBeGreaterThanOrEqual(3);
    },
  );

  it("no two series look alike", () => {
    for (let i = 0; i < SERIES_COLORS.length; i += 1) {
      for (let j = i + 1; j < SERIES_COLORS.length; j += 1) {
        expect(
          distance(SERIES_COLORS[i], SERIES_COLORS[j]),
          `${SERIES_COLORS[i]} and ${SERIES_COLORS[j]}`,
        ).toBeGreaterThan(45);
      }
    }
  });
});
