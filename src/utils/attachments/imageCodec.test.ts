import { afterEach, describe, expect, it, vi } from "vitest";
import { UnreadableAttachmentError } from "./errors";
import { withDecodedImage } from "./imageCodec";

const file = new Blob(["photo"], { type: "image/jpeg" });

const stubImage = (decode: () => Promise<void>) => {
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      decoding = "";
      naturalWidth = 40;
      naturalHeight = 30;
      decode = decode;
    },
  );
  URL.createObjectURL = vi.fn(() => "blob:photo");
  URL.revokeObjectURL = vi.fn();
};
const size = (image: { width: number; height: number }) => [
  image.width,
  image.height,
];

afterEach(() => vi.unstubAllGlobals());

describe("opening a photo", () => {
  it("uses the browser's own image where that works", async () => {
    stubImage(async () => undefined);
    expect(await withDecodedImage(file, size)).toEqual([40, 30]);
  });

  it("opens a very large photo another way when Android refuses it", async () => {
    stubImage(() => Promise.reject(new Error("cannot be decoded")));
    const close = vi.fn();
    vi.stubGlobal("createImageBitmap", async () => ({
      width: 5292,
      height: 7056,
      close,
    }));
    expect(await withDecodedImage(file, size)).toEqual([5292, 7056]);
    expect(close).toHaveBeenCalledOnce();
  });

  it("says so when the file is damaged", async () => {
    stubImage(() => Promise.reject(new Error("cannot be decoded")));
    vi.stubGlobal("createImageBitmap", () => Promise.reject(new Error("no")));
    await expect(withDecodedImage(file, size)).rejects.toBeInstanceOf(
      UnreadableAttachmentError,
    );
  });
});
