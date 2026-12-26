import { describe, expect, it } from "vitest";
import { readPhoto, type RunModel } from "./photoReader";
import {
  boxesFrom,
  finderInput,
  lineInput,
  textFrom,
  type Pixels,
} from "./textFinder";

const picture = (width: number, height: number): Pixels => ({
  data: new Uint8ClampedArray(width * height * 4).fill(255),
  width,
  height,
});

/** A map with one marked bar, optionally at a slope. */
const bar = (
  width: number,
  height: number,
  box: { x: number; y: number; w: number; h: number; slope?: number },
) => {
  const map = new Float32Array(width * height);
  for (let x = box.x; x < box.x + box.w; x++)
    for (let y = 0; y < box.h; y++) {
      const row = Math.round(box.y + y + (x - box.x) * (box.slope ?? 0));
      map[row * width + x] = 0.9;
    }
  return map;
};

describe("finding print", () => {
  it("puts a box around a marked line, a little larger than the mark", () => {
    const [box, ...rest] = boxesFrom(
      bar(200, 100, { x: 40, y: 30, w: 100, h: 10 }),
      200,
      100,
    );
    expect(rest).toHaveLength(0);
    expect(box.x).toBeCloseTo(90, 0);
    expect(box.y).toBeCloseTo(35, 0);
    expect(box.angle).toBeCloseTo(0, 5);
    expect(box.width).toBeGreaterThan(100);
    expect(box.height).toBeGreaterThan(10);
  });

  it("follows the slope of a tilted line", () => {
    const [box] = boxesFrom(
      bar(300, 200, { x: 40, y: 40, w: 200, h: 12, slope: 0.2 }),
      300,
      200,
    );
    expect(box.angle).toBeCloseTo(Math.atan(0.2), 1);
  });

  it("keeps two lines apart and ignores specks and doubtful marks", () => {
    const map = bar(200, 100, { x: 10, y: 10, w: 120, h: 8 });
    bar(200, 100, { x: 10, y: 60, w: 120, h: 8 }).forEach((value, i) => {
      if (value) map[i] = value;
    });
    map[90 * 200 + 190] = 1;
    bar(200, 100, { x: 10, y: 35, w: 120, h: 8 }).forEach((value, i) => {
      if (value) map[i] = 0.3;
    });
    expect(boxesFrom(map, 200, 100)).toHaveLength(2);
  });

  it("gives the models blue first, then green and red", () => {
    const pixels = picture(1, 1);
    pixels.data.set([255, 0, 0, 255]);
    const [blue, green, red] = finderInput(pixels);
    expect(red).toBeGreaterThan(0);
    expect(green).toBeLessThan(0);
    expect(blue).toBeLessThan(0);
  });
});

describe("reading a line", () => {
  it("cuts lines to 48 pixels high and pads short ones", () => {
    const line = lineInput(picture(400, 100), {
      x: 200,
      y: 50,
      width: 100,
      height: 48,
      angle: 0,
    });
    expect(line.width).toBe(320);
    expect(line.input).toHaveLength(3 * 48 * 320);
    // White paper inside the line, nothing in the padding.
    expect(line.input[0]).toBeCloseTo(1);
    expect(line.input[319]).toBe(0);
  });

  it("drops blanks and repeats, and keeps a real double letter", () => {
    const letters = ["", "4", "7"];
    const steps = [1, 1, 0, 1, 2].flatMap((best) =>
      letters.map((_, i) => (i === best ? 0.9 : 0.05)),
    );
    const { text, confidence } = textFrom(new Float32Array(steps), letters);
    expect(text).toBe("447");
    expect(confidence).toBeCloseTo(0.9);
  });
});

describe("reading a photo", () => {
  const letters = ["", "A"];
  const answer = (sure: number) => new Float32Array([1 - sure, sure]);
  const find =
    (map: Float32Array): RunModel =>
    async () =>
      map;

  it("returns nothing for a photo without print", async () => {
    const blank = picture(64, 64);
    expect(
      await readPhoto(blank, blank, {
        find: find(new Float32Array(64 * 64)),
        read: async () => answer(1),
        letters,
      }),
    ).toEqual([]);
  });

  it("leaves out what it could not read", async () => {
    const photo = picture(224, 96);
    const map = bar(224, 96, { x: 20, y: 40, w: 160, h: 12 });
    const read = (sure: number) =>
      readPhoto(photo, photo, {
        find: find(map),
        read: async () => answer(sure),
        letters,
      });
    expect(await read(0.55)).toHaveLength(0);
    expect(await read(0.95)).toMatchObject([{ text: "A" }]);
  });

  it("turns a photo taken upside down, so the top line comes first", async () => {
    const photo = picture(224, 128);
    const map = bar(224, 128, { x: 20, y: 20, w: 160, h: 12 });
    bar(224, 128, { x: 20, y: 90, w: 160, h: 12 }).forEach((value, i) => {
      if (value) map[i] = value;
    });
    // Two samples per box: as it lies (poor), then turned over (good).
    let calls = 0;
    const pieces = await readPhoto(photo, photo, {
      find: find(map),
      read: async () => answer(calls++ < 2 ? 0.51 : 0.95),
      letters,
    });
    expect(pieces).toHaveLength(2);
    // y runs upwards: the line lowest in the picture is now the highest.
    expect(pieces[1].left.y).toBeGreaterThan(pieces[0].left.y);
    expect(pieces[0].right.x).toBeGreaterThan(pieces[0].left.x);
  });
});
