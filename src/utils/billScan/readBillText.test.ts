import { describe, expect, it } from "vitest";
import { textRows } from "./readBillText";

describe("textRows", () => {
  it("puts table labels back beside their values", () => {
    // Drawing order: every label first, then every value.
    const rows = textRows([
      { text: "Date of Transaction", x: 50, y: 700, height: 10 },
      { text: "Transaction Amount(Rs.)", x: 50, y: 680, height: 10 },
      { text: "2026-12-07", x: 400, y: 701, height: 10 },
      { text: "148000.0", x: 400, y: 679, height: 10 },
    ]);
    expect(rows).toEqual([
      "Date of Transaction  2026-12-07",
      "Transaction Amount(Rs.)  148000.0",
    ]);
  });

  it("drops empty pieces", () => {
    expect(textRows([{ text: " ", x: 0, y: 0, height: 10 }])).toEqual([]);
  });
});
