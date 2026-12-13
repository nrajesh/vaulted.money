/**
 * Stands in for `createBillReader` in API tests: pdf.js and the OCR engine
 * need a browser. It reads the text shown by a simple PDF's `(text) Tj`
 * operators, one line each, which is what pdf.js returns for such a file.
 */
export const fakeCreateBillReader = () => ({
  async read(file: File) {
    const raw = new TextDecoder("latin1").decode(await file.arrayBuffer());
    if (!raw.startsWith("%PDF")) throw new Error("not a PDF");
    return [...raw.matchAll(/\(((?:[^()\\]|\\.)*)\)\s*Tj/g)]
      .map((m) => m[1])
      .join("\n");
  },
  async close() {},
});
