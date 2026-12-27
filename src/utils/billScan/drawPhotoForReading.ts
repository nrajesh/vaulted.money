import {
  withDecodedImage,
  type DecodedImage,
} from "@/utils/attachments/imageCodec";
import { fitWithin } from "@/utils/attachments/limits";
import type { Pixels } from "./textFinder";

/** Long side while looking for lines of print. */
const FIND_SIDE = 1280;
/** Long side while reading them; iOS limits canvas memory. */
const READ_SIDE = 2600;

const draw = (
  source: CanvasImageSource,
  width: number,
  height: number,
): Pixels => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No 2D canvas");
  context.imageSmoothingQuality = "high";
  // White behind transparent PNGs, which would otherwise turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(source, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  canvas.width = 0;
  canvas.height = 0;
  return { data, width, height };
};

/** A picture in the two sizes the reader needs. */
export const pixelsForReading = ({ source, width, height }: DecodedImage) => {
  // The finding model needs sides that are a multiple of 32.
  const scale = Math.min(2, FIND_SIDE / Math.max(width, height));
  const side = (value: number) =>
    Math.max(32, Math.round((value * scale) / 32) * 32);
  const size = fitWithin(width, height, READ_SIDE);
  return {
    small: draw(source, side(width), side(height)),
    photo: draw(source, size.width, size.height),
  };
};

/**
 * Drawn from the original photo, not from the 1600px copy that is attached:
 * with a lot of table around the bill that copy has too few pixels per letter.
 */
export const drawPhotoForReading = (file: Blob) =>
  withDecodedImage(file, pixelsForReading);
