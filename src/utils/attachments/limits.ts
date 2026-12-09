/** Size rules for attachments (spec 036). */

/** Files over this are refused before anything is read. */
export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
/** Photos and rendered PDF pages are scaled so their long side fits this. */
export const MAX_IMAGE_LONG_SIDE = 1600;
/** PDFs up to this size are kept as PDF; larger ones become one image. */
export const KEEP_PDF_MAX_BYTES = 500 * 1024;
/** Pages rendered from a large PDF. */
export const MAX_PDF_PAGES = 5;
export const WEBP_QUALITY = 0.7;
export const JPEG_QUALITY = 0.75;

/**
 * The size to draw an image at: the long side at most `maxLongSide`, never
 * enlarged, at least 1px each way.
 */
export const fitWithin = (
  width: number,
  height: number,
  maxLongSide = MAX_IMAGE_LONG_SIDE,
): { width: number; height: number } => {
  const longSide = Math.max(width, height);
  const scale = longSide > maxLongSide ? maxLongSide / longSide : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
};
