/**
 * The arithmetic around the text-reading models (PP-OCRv6, see
 * `photoReader.ts`): a first model marks where print is, a second one reads
 * one straightened line at a time. No canvas and no OpenCV, so it runs the
 * same everywhere and is tested in Node.
 */

/** Red, green, blue and alpha per pixel, as a canvas gives them. */
export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** A line of print: its middle, its size and the slope it is written at. */
export interface TextBox {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Radians, clockwise on screen. */
  angle: number;
}

/** From the model's own settings (inference.yml). */
const MARK_LEVEL = 0.2;
const BOX_LEVEL = 0.45;
const UNCLIP = 1.4;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];
/** The reading model takes lines 48 pixels high. */
const LINE_HEIGHT = 48;
const MIN_LINE_WIDTH = 320;
const MAX_LINE_WIDTH = 2400;

type Point = [number, number];

/** Pixels as the finding model wants them: blue, green, red planes. */
export const finderInput = ({ data, width, height }: Pixels): Float32Array => {
  const input = new Float32Array(3 * width * height);
  const plane = width * height;
  for (let i = 0; i < plane; i++) {
    for (let c = 0; c < 3; c++) {
      input[c * plane + i] = (data[i * 4 + 2 - c] / 255 - MEAN[c]) / STD[c];
    }
  }
  return input;
};

const cross = (o: Point, a: Point, b: Point) =>
  (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

const hullOf = (points: Point[]): Point[] => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (from: Point[]) => {
    const side: Point[] = [];
    for (const point of from) {
      while (
        side.length > 1 &&
        cross(side[side.length - 2], side[side.length - 1], point) <= 0
      )
        side.pop();
      side.push(point);
    }
    side.pop();
    return side;
  };
  return [...half(sorted), ...half(sorted.reverse())];
};

/** The smallest rectangle, at any angle, around the points. */
const tightBox = (points: Point[]): TextBox => {
  const hull = hullOf(points);
  let best: TextBox | undefined;
  for (let i = 0; i < hull.length; i++) {
    const [a, b] = [hull[i], hull[(i + 1) % hull.length]];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    let [minU, maxU, minV, maxV] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, y] of hull) {
      const u = x * cos + y * sin;
      const v = y * cos - x * sin;
      minU = Math.min(minU, u);
      maxU = Math.max(maxU, u);
      minV = Math.min(minV, v);
      maxV = Math.max(maxV, v);
    }
    const [width, height] = [maxU - minU, maxV - minV];
    if (best && width * height >= best.width * best.height) continue;
    const [u, v] = [(minU + maxU) / 2, (minV + maxV) / 2];
    best = {
      x: u * cos - v * sin,
      y: u * sin + v * cos,
      width,
      height,
      angle,
    };
  }
  best ??= { x: points[0][0], y: points[0][1], width: 1, height: 1, angle: 0 };
  // Turned so the angle is within 45 degrees of level; "width" may then be
  // the short side, which is how a sideways photo is recognised.
  while (best.angle > Math.PI / 4) {
    best = {
      ...best,
      angle: best.angle - Math.PI / 2,
      width: best.height,
      height: best.width,
    };
  }
  while (best.angle <= -Math.PI / 4) {
    best = {
      ...best,
      angle: best.angle + Math.PI / 2,
      width: best.height,
      height: best.width,
    };
  }
  return best;
};

/** Turns the finding model's map (0 to 1 per pixel) into boxes. */
export const boxesFrom = (
  map: Float32Array,
  width: number,
  height: number,
): TextBox[] => {
  const seen = new Uint8Array(map.length);
  const boxes: TextBox[] = [];
  for (let start = 0; start < map.length; start++) {
    if (seen[start] || map[start] <= MARK_LEVEL) continue;
    const patch = [start];
    seen[start] = 1;
    // Only the ends of each row matter for the outline.
    const ends = new Map<number, [number, number]>();
    for (let i = 0; i < patch.length; i++) {
      const x = patch[i] % width;
      const y = (patch[i] - x) / width;
      const row = ends.get(y);
      if (!row) ends.set(y, [x, x]);
      else if (x < row[0]) row[0] = x;
      else if (x > row[1]) row[1] = x;
      for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++)
        for (
          let nx = Math.max(0, x - 1);
          nx <= Math.min(width - 1, x + 1);
          nx++
        ) {
          const next = ny * width + nx;
          if (seen[next] || map[next] <= MARK_LEVEL) continue;
          seen[next] = 1;
          patch.push(next);
        }
    }
    if (patch.length < 12) continue;
    const box = tightBox(
      [...ends].flatMap(([y, [from, to]]): Point[] => [
        [from, y],
        [to + 1, y],
        [from, y + 1],
        [to + 1, y + 1],
      ]),
    );
    if (Math.min(box.width, box.height) < 3) continue;

    // How sure the model is, over the whole box rather than its best pixels.
    const [cos, sin] = [Math.cos(box.angle), Math.sin(box.angle)];
    let [sum, count] = [0, 0];
    for (let v = 0.5 - box.height / 2; v < box.height / 2; v++) {
      for (let u = 0.5 - box.width / 2; u < box.width / 2; u++) {
        const x = Math.floor(box.x + u * cos - v * sin);
        const y = Math.floor(box.y + u * sin + v * cos);
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        sum += map[y * width + x];
        count += 1;
      }
    }
    if (sum / count < BOX_LEVEL) continue;

    // The model marks the core of a line; grow it to the full letters.
    const grow =
      (box.width * box.height * UNCLIP) / (2 * (box.width + box.height));
    boxes.push({
      ...box,
      width: box.width + 2 * grow,
      height: box.height + 2 * grow,
    });
  }
  return boxes;
};

export type Turn = 0 | 90 | 180 | 270;

/** One line cut out and straightened, as the reading model wants it. */
export const lineInput = (
  { data, width, height }: Pixels,
  box: TextBox,
  turn: Turn = 0,
): { input: Float32Array; width: number } => {
  const sideways = turn === 90 || turn === 270;
  const [long, high] = sideways
    ? [box.height, box.width]
    : [box.width, box.height];
  const used = Math.min(
    MAX_LINE_WIDTH,
    Math.max(8, Math.ceil((LINE_HEIGHT * long) / high)),
  );
  const lineWidth = Math.max(MIN_LINE_WIDTH, used);
  const input = new Float32Array(3 * LINE_HEIGHT * lineWidth);
  const angle = box.angle + (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const plane = LINE_HEIGHT * lineWidth;
  // Several samples per pixel when the print is larger than 48 pixels.
  const samples = Math.max(1, Math.min(4, Math.round(high / LINE_HEIGHT)));
  for (let row = 0; row < LINE_HEIGHT; row++) {
    for (let column = 0; column < used; column++) {
      const total = [0, 0, 0];
      for (let s = 0; s < samples * samples; s++) {
        const u =
          ((column + ((s % samples) + 0.5) / samples) / used - 0.5) * long;
        const v =
          ((row + (Math.floor(s / samples) + 0.5) / samples) / LINE_HEIGHT -
            0.5) *
          high;
        const x = Math.min(
          width - 1.001,
          Math.max(0, box.x + u * cos - v * sin - 0.5),
        );
        const y = Math.min(
          height - 1.001,
          Math.max(0, box.y + u * sin + v * cos - 0.5),
        );
        const [x0, y0] = [Math.floor(x), Math.floor(y)];
        const [fx, fy] = [x - x0, y - y0];
        const at = (y0 * width + x0) * 4;
        for (let c = 0; c < 3; c++) {
          const i = at + 2 - c;
          total[c] +=
            (data[i] * (1 - fx) + data[i + 4] * fx) * (1 - fy) +
            (data[i + width * 4] * (1 - fx) + data[i + width * 4 + 4] * fx) *
              fy;
        }
      }
      for (let c = 0; c < 3; c++) {
        input[c * plane + row * lineWidth + column] =
          total[c] / (samples * samples) / 127.5 - 1;
      }
    }
  }
  return { input, width: lineWidth };
};

/**
 * The reading model's answer as text: per step the likeliest letter, with
 * repeats and blanks dropped. `letters[0]` is the blank.
 */
export const textFrom = (
  scores: Float32Array,
  letters: string[],
): { text: string; confidence: number } => {
  const size = letters.length;
  let text = "";
  let sum = 0;
  let count = 0;
  let last = 0;
  for (let step = 0; step < scores.length; step += size) {
    let best = 0;
    for (let i = 1; i < size; i++) {
      if (scores[step + i] > scores[step + best]) best = i;
    }
    if (best !== 0 && best !== last) {
      text += letters[best];
      sum += scores[step + best];
      count += 1;
    }
    last = best;
  }
  return { text, confidence: count ? sum / count : 0 };
};
