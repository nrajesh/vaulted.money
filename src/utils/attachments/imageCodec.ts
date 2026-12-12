import { JPEG_QUALITY, WEBP_QUALITY, fitWithin } from "./limits";
import { UnreadableAttachmentError } from "./errors";

/**
 * Browser image work for attachments. Kept apart from convertAttachment so
 * tests (jsdom has no canvas) can replace it.
 */

/**
 * Decodes an image through an <img> element, which reads HEIC on iPhone and
 * lets the browser decode without us creating a full-size canvas (iOS limits
 * canvas memory). The result is drawn straight at its final size.
 */
export const drawImageFileScaled = async (
  file: Blob,
): Promise<HTMLCanvasElement> => {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    const size = fitWithin(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No 2D canvas");
    context.imageSmoothingQuality = "high";
    // White behind transparent PNGs so they don't turn black as JPEG.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(image, 0, 0, size.width, size.height);
    image.src = "";
    return canvas;
  } catch (error) {
    throw new UnreadableAttachmentError(error);
  } finally {
    URL.revokeObjectURL(url);
  }
};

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
