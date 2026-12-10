/**
 * Writes a small one-page PDF receipt (payee, date, total). Used by the demo
 * data so attached bills have something real to show; text-based, so later
 * bill scanning can read it without OCR. Pure string building, no canvas.
 */
export interface ReceiptLines {
  payee: string;
  date: string;
  total: string;
  lines?: string[];
}

/**
 * PDF strings: escape backslashes and parentheses. Accented Latin letters
 * (é in "Café") are written as octal escapes in WinAnsi, so the file stays
 * plain ASCII; anything beyond that becomes "?".
 */
const pdfText = (text: string) =>
  text
    .replace(/[\\()]/g, (c) => `\\${c}`)
    .replace(/[^\x20-\x7e]/g, (c) => {
      const code = c.charCodeAt(0);
      return code >= 0xa0 && code <= 0xff ? `\\${code.toString(8)}` : "?";
    });

export const buildReceiptPdf = ({
  payee,
  date,
  total,
  lines = [],
}: ReceiptLines): Uint8Array<ArrayBuffer> => {
  const rows: [number, number, string][] = [
    [18, 760, payee],
    [11, 736, date],
    ...lines.map((line, i): [number, number, string] => [
      11,
      700 - i * 18,
      line,
    ]),
    [14, 690 - lines.length * 18 - 20, `Total ${total}`],
  ];
  const content = rows
    .map(
      ([size, y, text]) =>
        `BT /F1 ${size} Tf 72 ${y} Td (${pdfText(text)}) Tj ET`,
    )
    .join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets
    .map((o) => `${String(o).padStart(10, "0")} 00000 n \n`)
    .join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
};
