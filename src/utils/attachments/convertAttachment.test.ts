import { beforeEach, describe, expect, it, vi } from "vitest";

// jsdom has no canvas: the browser image and PDF work is replaced here and
// checked in a real browser (see specs/036 test plan).
const drawImageFileScaled = vi.fn();
const encodeCanvas = vi.fn();
const renderPdfToCanvas = vi.fn();
vi.mock("./imageCodec", () => ({ drawImageFileScaled, encodeCanvas }));
vi.mock("./pdfPages", () => ({ renderPdfToCanvas }));

const {
  convertAttachment,
  sha256Hex,
  storedFileName,
  AttachmentTooLargeError,
  UnreadableAttachmentError,
} = await import("./convertAttachment");
const { fitWithin, MAX_ATTACHMENT_BYTES, KEEP_PDF_MAX_BYTES } =
  await import("./limits");

const fileOf = (
  bytes: Uint8Array<ArrayBuffer> | string,
  name: string,
  type: string,
) => new File([bytes], name, { type });

/** A File whose reported size is `size` without allocating it. */
const fileOfSize = (size: number, name: string, type: string) => {
  const file = fileOf("%PDF-1.7", name, type);
  Object.defineProperty(file, "size", { value: size });
  return file;
};

describe("fitWithin", () => {
  it.each([
    [4000, 3000, 1600, 1200],
    [3000, 4000, 1200, 1600],
    [800, 600, 800, 600],
    [1600, 1600, 1600, 1600],
    [10000, 1, 1600, 1],
  ])("%ix%i → %ix%i", (w, h, ew, eh) => {
    expect(fitWithin(w, h)).toEqual({ width: ew, height: eh });
  });
});

describe("storedFileName", () => {
  it("uses the extension of what is stored", () => {
    expect(storedFileName("IMG_0042.HEIC", "image/webp")).toBe("IMG_0042.webp");
    expect(storedFileName("scan.png", "image/jpeg")).toBe("scan.jpg");
    expect(storedFileName("invoice.v2.pdf", "application/pdf")).toBe(
      "invoice.v2.pdf",
    );
    expect(storedFileName(".pdf", "application/pdf")).toBe("attachment.pdf");
  });
});

describe("sha256Hex", () => {
  it("is stable and matches the known digest", async () => {
    const data = new TextEncoder().encode("abc").buffer;
    expect(await sha256Hex(data)).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("convertAttachment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const canvas = {};
    drawImageFileScaled.mockResolvedValue(canvas);
    renderPdfToCanvas.mockResolvedValue(canvas);
    encodeCanvas.mockResolvedValue({
      blob: new Blob([new Uint8Array([9, 9])], { type: "image/webp" }),
      mimeType: "image/webp",
    });
  });

  it("refuses a file over 25 MB before reading it", async () => {
    const file = fileOfSize(
      MAX_ATTACHMENT_BYTES + 1,
      "big.pdf",
      "application/pdf",
    );
    const read = vi.spyOn(file, "arrayBuffer");
    await expect(convertAttachment(file)).rejects.toBeInstanceOf(
      AttachmentTooLargeError,
    );
    expect(read).not.toHaveBeenCalled();
  });

  it("keeps a small PDF as PDF, untouched", async () => {
    const file = fileOf("%PDF-1.7 body", "bill.pdf", "application/pdf");
    const result = await convertAttachment(file);
    expect(result.mime_type).toBe("application/pdf");
    expect(new TextDecoder().decode(result.data)).toBe("%PDF-1.7 body");
    expect(result.sha256).toHaveLength(64);
    expect(renderPdfToCanvas).not.toHaveBeenCalled();
  });

  it("turns a large PDF into an image", async () => {
    const file = fileOfSize(
      KEEP_PDF_MAX_BYTES + 1,
      "big.pdf",
      "application/pdf",
    );
    const result = await convertAttachment(file);
    expect(renderPdfToCanvas).toHaveBeenCalledOnce();
    expect(result).toMatchObject({
      mime_type: "image/webp",
      file_name: "big.webp",
      size_bytes: 2,
      original_size_bytes: KEEP_PDF_MAX_BYTES + 1,
    });
  });

  it("converts a photo, falling back to JPEG where WebP can't be written", async () => {
    encodeCanvas.mockResolvedValue({
      blob: new Blob([new Uint8Array([1])], { type: "image/jpeg" }),
      mimeType: "image/jpeg",
    });
    const result = await convertAttachment(
      fileOf(new Uint8Array([1, 2, 3]), "IMG_1.HEIC", ""),
    );
    expect(drawImageFileScaled).toHaveBeenCalledOnce();
    expect(result.mime_type).toBe("image/jpeg");
    expect(result.file_name).toBe("IMG_1.jpg");
  });

  it("hashes the original file, so the same bill gives the same hash", async () => {
    const a = await convertAttachment(fileOf("same", "a.png", "image/png"));
    const b = await convertAttachment(fileOf("same", "b.png", "image/png"));
    const c = await convertAttachment(fileOf("other", "c.png", "image/png"));
    expect(a.sha256).toBe(b.sha256);
    expect(c.sha256).not.toBe(a.sha256);
  });

  it("fails cleanly on a corrupt PDF or an unknown file", async () => {
    await expect(
      convertAttachment(fileOf("not a pdf", "x.pdf", "application/pdf")),
    ).rejects.toBeInstanceOf(UnreadableAttachmentError);
    await expect(
      convertAttachment(fileOf("hello", "notes.txt", "text/plain")),
    ).rejects.toBeInstanceOf(UnreadableAttachmentError);
  });

  it("passes on a decode failure as unreadable", async () => {
    drawImageFileScaled.mockRejectedValue(new UnreadableAttachmentError());
    await expect(
      convertAttachment(fileOf("junk", "photo.jpg", "image/jpeg")),
    ).rejects.toBeInstanceOf(UnreadableAttachmentError);
  });
});
