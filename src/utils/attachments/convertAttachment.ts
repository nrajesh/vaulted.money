import type { AttachmentMimeType } from "@/types/dataProvider";
import { drawImageFileScaled, encodeCanvas } from "./imageCodec";
import { renderPdfToCanvas } from "./pdfPages";
import { KEEP_PDF_MAX_BYTES, MAX_ATTACHMENT_BYTES } from "./limits";
import { AttachmentTooLargeError, UnreadableAttachmentError } from "./errors";

export { AttachmentTooLargeError, UnreadableAttachmentError } from "./errors";

/** A picked file, ready to store with `DataProvider.saveAttachment`. */
export interface ConvertedAttachment {
  file_name: string;
  mime_type: AttachmentMimeType;
  size_bytes: number;
  original_size_bytes: number;
  sha256: string;
  data: ArrayBuffer;
}

/** SHA-256 of the file as picked, in hex: how the same bill is recognised. */
export const sha256Hex = async (data: ArrayBuffer): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
};

const EXTENSIONS: Record<AttachmentMimeType, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "application/pdf": "pdf",
};

/** The picked name with the extension of what is actually stored. */
export const storedFileName = (name: string, mimeType: AttachmentMimeType) => {
  const base = name.replace(/\.[^./\\]*$/, "").trim() || "attachment";
  return `${base}.${EXTENSIONS[mimeType]}`;
};

const isPdf = (file: File) =>
  file.type === "application/pdf" || /\.pdf$/i.test(file.name);

/** Images the browser may decode; HEIC works where the WebView reads it. */
const looksLikeImage = (file: File) =>
  file.type.startsWith("image/") ||
  /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name);

/**
 * Turns a picked file into what is stored (spec 036):
 * - over 25 MB: refused before it is read;
 * - PDF up to 500 KB: kept as is;
 * - larger PDF: its first pages as one image;
 * - photo: scaled to 1600px on the long side, WebP (JPEG where WebP can't be
 *   written).
 * Anything else, or a file that can't be decoded, throws
 * UnreadableAttachmentError.
 */
export const convertAttachment = async (
  file: File,
): Promise<ConvertedAttachment> => {
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new AttachmentTooLargeError(file.size);
  }
  if (!isPdf(file) && !looksLikeImage(file)) {
    throw new UnreadableAttachmentError();
  }
  const original = await file.arrayBuffer();
  const sha256 = await sha256Hex(original);

  if (isPdf(file)) {
    if (!startsWithPdfHeader(original)) throw new UnreadableAttachmentError();
    if (file.size <= KEEP_PDF_MAX_BYTES) {
      return {
        file_name: storedFileName(file.name, "application/pdf"),
        mime_type: "application/pdf",
        size_bytes: original.byteLength,
        original_size_bytes: file.size,
        sha256,
        data: original,
      };
    }
    return fromCanvas(await renderPdfToCanvas(original), file, sha256);
  }
  return fromCanvas(await drawImageFileScaled(file), file, sha256);
};

const startsWithPdfHeader = (data: ArrayBuffer) =>
  new TextDecoder().decode(new Uint8Array(data.slice(0, 1024))).includes("%PDF-");

const fromCanvas = async (
  canvas: HTMLCanvasElement,
  file: File,
  sha256: string,
): Promise<ConvertedAttachment> => {
  const { blob, mimeType } = await encodeCanvas(canvas);
  const data = await blob.arrayBuffer();
  return {
    file_name: storedFileName(file.name, mimeType),
    mime_type: mimeType,
    size_bytes: data.byteLength,
    original_size_bytes: file.size,
    sha256,
    data,
  };
};
