import { JPEG_QUALITY, WEBP_QUALITY, fitWithin } from "./limits";
import { UnreadableAttachmentError } from "./errors";

/**
 * Browser image work for attachments. Kept apart from convertAttachment so
 * tests (jsdom has no canvas) can replace it.
 */

/** A picture ready to draw, whichever way it was opened. */
export interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
}

/** Decodes an image file for `handle`, and lets go of its memory afterwards. */
export const withDecodedImage = async <T>(
  file: Blob,
  handle: (image: DecodedImage) => T,
): Promise<T> => {
  const url = URL.createObjectURL(file);
  const image = new Image();
  let bitmap: ImageBitmap | undefined;
  try {
    image.decoding = "async";
    image.src = url;
    try {
      await image.decode();
    } catch (error) {
      // Android refuses to decode() very large photos (a 37 megapixel one),
      // yet opens the same file this way. A damaged file fails both.
      if (typeof createImageBitmap !== "function") throw error;
      bitmap = await createImageBitmap(file);
    }
    return handle(
      bitmap
        ? { source: bitmap, width: bitmap.width, height: bitmap.height }
        : {
            source: image,
            width: image.naturalWidth,
            height: image.naturalHeight,
          },
    );
  } catch (error) {
    throw new UnreadableAttachmentError(error);
  } finally {
    bitmap?.close();
    image.src = "";
    URL.revokeObjectURL(url);
  }
};

/**
 * Decodes an image through an <img> element, which reads HEIC on iPhone and
 * lets the browser decode without us creating a full-size canvas (iOS limits
 * canvas memory). The result is drawn straight at its final size.
 */
export const drawImageFileScaled = async (
  file: Blob,
): Promise<HTMLCanvasElement> =>
  withDecodedImage(file, (image) => {
    const size = fitWithin(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No 2D canvas");
    context.imageSmoothingQuality = "high";
    // White behind transparent PNGs so they don't turn black as JPEG.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(image.source, 0, 0, size.width, size.height);
    return canvas;
  });

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * Encodes as WebP, or JPEG where the browser cannot write WebP (Safari
 * quietly returns PNG then, so the type is checked, never assumed).
 * Frees the canvas afterwards.
 */
export const encodeCanvas = async (
  canvas: HTMLCanvasElement,
): Promise<{ blob: Blob; mimeType: "image/webp" | "image/jpeg" }> => {
  try {
    const webp = await toBlob(canvas, "image/webp", WEBP_QUALITY);
    if (webp?.type === "image/webp")
      return { blob: webp, mimeType: "image/webp" };
    const jpeg = await toBlob(canvas, "image/jpeg", JPEG_QUALITY);
    if (!jpeg) throw new Error("Canvas could not be encoded");
    return { blob: jpeg, mimeType: "image/jpeg" };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
};
