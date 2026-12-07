import { describe, expect, it } from "vitest";
// @ts-expect-error plain ES module without type declarations
import { buildSlide, fitHeadline, headlineToHtml } from "./slide.mjs";
import en from "../shared/strings/en.json";

type Device = {
  image: string;
  theme: "dark" | "light";
  transform: "straight" | "faceLeft" | "faceRight" | "sideways";
  visibleFraction: number;
  highlight?: { x: number; y: number; w: number; h: number } | null;
};
type Slide = {
  width: number;
  height: number;
  page: "dark" | "light";
  headlineHtml: string;
  sub?: string;
  body: string;
  callouts: string[];
  devices: Device[];
  statusBar: { time: string; network: string };
};
const slide = buildSlide as (
  set: string,
  id: number,
  strings: object,
  crops?: Record<string, number>,
  highlights?: Record<string, { x: number; y: number; w: number; h: number }>,
) => Slide;

describe("buildSlide", () => {
  it("hands a single device the box of the feature to enlarge", () => {
    const box = { x: 0.03, y: 0.3, w: 0.94, h: 0.2 };
    const two = slide("iphone69", 2, en, {}, { "iphone-dark-2.png": box });
    expect(two.devices[0].highlight).toEqual(box);
    expect(slide("iphone69", 3, en).devices[0].highlight).toBeNull();
  });

  it("keeps the lens to phones", () => {
    const box = { x: 0.03, y: 0.3, w: 0.94, h: 0.05 };
    for (const [set, device] of [
      ["ipad13", "ipad"],
      ["duoInner", "duoInner"],
      ["duoOuter", "duoOuter"],
      ["playTablet7", "androidTablet"],
    ]) {
      const four = slide(set, 4, en, {}, { [`${device}-dark-4.png`]: box });
      expect(four.devices[0].highlight).toBeNull();
    }
    const phone = slide("playPhone", 4, en, {}, { "android-dark-4.png": box });
    expect(phone.devices[0].highlight).toEqual(box);
  });

  it("leaves the callouts off squat images so the screen shows", () => {
    for (const set of ["ipad13", "duoInner", "duoOuter"])
      expect(slide(set, 4, en).callouts).toEqual([]);
    expect(slide("playTablet7", 4, en).callouts).toHaveLength(2);
  });

  it("shows the closed Duo in front of the open one in shot 8", () => {
    const eight = slide("duoInner", 8, en) as Slide & { layout?: string };
    expect(eight.layout).toBe("fold");
    expect(eight.devices.map((d) => [d.image, d.transform, d.theme])).toEqual([
      ["duoInner-dark-8.png", "sideways", "dark"],
      ["duoOuter-dark-8.png", "straight", "dark"],
    ]);
  });

  it("draws the desktop set as one laptop, never a pair of windows", () => {
    const one = slide("desktop", 1, en);
    expect(one.devices).toHaveLength(1);
    expect(one.devices[0].image).toBe("mac-light-1.png");
  });

  it("makes shot 1 a face-off of a dark and a light phone", () => {
    const { devices, page } = slide("iphone69", 1, en);
    expect(page).toBe("dark");
    expect(devices.map((d) => [d.transform, d.theme])).toEqual([
      ["faceLeft", "dark"],
      ["faceRight", "light"],
    ]);
  });

  it("puts the dark app on a light page and the other way round", () => {
    const two = slide("iphone69", 2, en);
    expect(two.page).toBe("light");
    expect(two.devices[0].theme).toBe("dark");
    const three = slide("iphone69", 3, en);
    expect(three.page).toBe("dark");
    expect(three.devices[0].theme).toBe("light");
  });

  it("uses the set's exact size", () => {
    expect(slide("ipad13", 6, en).width).toBe(2064);
    expect(slide("ipad13", 6, en).height).toBe(2752);
  });

  it("gives shot 4 its callouts and the whole AI assistant screen", () => {
    const four = slide("iphone69", 4, en);
    expect(four.callouts).toEqual([
      "Agents may need a second device",
      "Local AI keeps data off the cloud",
    ]);
    expect(four.devices[0].visibleFraction).toBe(1);
    // A capture can still pass a measured crop for a shot.
    const measured = slide("iphone69", 4, en, { "iphone-dark-4.png": 0.62 });
    expect(measured.devices[0].visibleFraction).toBe(0.62);
    expect(slide("iphone69", 3, en).devices[0].visibleFraction).toBe(1);
  });

  it("turns small tablets sideways for the two-panel shot", () => {
    expect(slide("duoInner", 6, en).devices[0].transform).toBe("sideways");
    expect(slide("ipad13", 6, en).devices[0].transform).toBe("straight");
  });

  it("points each device at its capture file", () => {
    expect(slide("playPhone", 2, en).devices[0].image).toBe(
      "android-dark-2.png",
    );
  });

  it("draws a 9:41 / 5G status bar", () => {
    expect(slide("iphone69", 2, en).statusBar).toEqual({
      time: "9:41",
      network: "5G",
    });
  });
});

describe("headlineToHtml", () => {
  it("marks accent words and escapes HTML", () => {
    expect(headlineToHtml("See where it *really* goes.")).toBe(
      "See where it <em>really</em> goes.",
    );
    expect(headlineToHtml("A <b> & *c*")).toBe("A &lt;b&gt; &amp; <em>c</em>");
  });
});

describe("fitHeadline", () => {
  const measure = (text: string, px: number) => text.length * px * 0.5;
  it("shrinks a long headline to fit, never above the start size", () => {
    const short = fitHeadline("Ask it like you'd say it.", 400, 60, measure);
    const long = fitHeadline(
      "Verwacht een melding voordat je je budget overschrijdt deze maand.",
      400,
      60,
      measure,
    );
    expect(short).toBeLessThanOrEqual(60);
    expect(long).toBeLessThan(short);
  });

  it("fits every line it produces within the width", () => {
    const px = fitHeadline(
      "Supercalifragilistic words everywhere",
      300,
      80,
      measure,
    );
    expect(measure("Supercalifragilistic", px)).toBeLessThanOrEqual(300);
  });
});
