import { describe, expect, it } from "vitest";
import { buildReceiptPdf } from "./receiptPdf";

describe("buildReceiptPdf", () => {
  it("writes accented letters in WinAnsi instead of a question mark", () => {
    const text = new TextDecoder().decode(
      buildReceiptPdf({ payee: "Café (Roma)", date: "2026-01-01", total: "1" }),
    );
    expect(text).toContain("(Caf\\351 \\(Roma\\)) Tj");
    expect(text).toContain("/WinAnsiEncoding");
  });
});
