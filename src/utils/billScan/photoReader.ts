import type { PhotoPiece } from "./photoRows";
import {
  boxesFrom,
  finderInput,
  lineInput,
  textFrom,
  type Pixels,
  type TextBox,
  type Turn,
} from "./textFinder";

/** Runs one model: numbers and their shape in, numbers out. */
export type RunModel = (
  input: Float32Array,
  shape: number[],
) => Promise<Float32Array>;

export interface PhotoModels {
  /** Marks where print is. */
  find: RunModel;
  /** Reads one line. */
  read: RunModel;
  letters: string[];
}

/** Below this a line is a crease, a logo or a barcode. */
const MIN_CONFIDENCE = 0.6;
/** Above this a sample of lines is surely the right way up. */
const SURE = 0.85;

/**
 * Reads a photo of a bill. `small` is the photo for finding print (sides a
 * multiple of 32), `photo` the same picture at full size for reading it.
 */
export const readPhoto = async (
  small: Pixels,
  photo: Pixels,
  { find, read, letters }: PhotoModels,
): Promise<PhotoPiece[]> => {
  const map = await find(finderInput(small), [1, 3, small.height, small.width]);
  const [sx, sy] = [photo.width / small.width, photo.height / small.height];
  const scale = (sx + sy) / 2;
  const boxes = boxesFrom(map, small.width, small.height).map((box) => ({
    ...box,
    x: box.x * sx,
    y: box.y * sy,
    width: box.width * scale,
    height: box.height * scale,
  }));
  if (boxes.length === 0) return [];

  const readBox = async (box: TextBox, turn: Turn) => {
    const line = lineInput(photo, box, turn);
    return textFrom(await read(line.input, [1, 3, 48, line.width]), letters);
  };

  // A photo taken sideways or upside down: try the longest lines each way.
  const long = (box: TextBox) => Math.max(box.width, box.height);
  const sample = [...boxes].sort((a, b) => long(b) - long(a)).slice(0, 5);
  const tall = sample.filter((box) => box.height > box.width).length;
  const turns: Turn[] = tall > sample.length / 2 ? [90, 270] : [0, 180];
  let turn = turns[0];
  let best = 0;
  for (const each of turns) {
    let sum = 0;
    for (const box of sample) sum += (await readBox(box, each)).confidence;
    if (sum / sample.length > best) {
      best = sum / sample.length;
      turn = each;
    }
    if (best > SURE) break;
  }

  const pieces: PhotoPiece[] = [];
  for (const box of boxes) {
    const { text, confidence } = await readBox(box, turn);
    if (confidence < MIN_CONFIDENCE || !text.trim()) continue;
    const sideways = turn === 90 || turn === 270;
    const half = (sideways ? box.height : box.width) / 2;
    // Turn the place of the line along with the page, y upwards.
    const angle = (turn * Math.PI) / 180;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const x = box.x * cos + box.y * sin;
    const y = -(box.y * cos - box.x * sin);
    const [dx, dy] = [Math.cos(box.angle) * half, -Math.sin(box.angle) * half];
    pieces.push({
      text: text.trim(),
      left: { x: x - dx, y: y - dy },
      right: { x: x + dx, y: y + dy },
      height: sideways ? box.width : box.height,
    });
  }
  return pieces;
};
