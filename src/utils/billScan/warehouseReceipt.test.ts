import { describe, expect, it } from "vitest";
import { extractBillFields } from "./extractBillFields";
import { rowsFromPhoto } from "./photoRows";

/*
 * A real till receipt photographed on a granite worktop (26 December 2026),
 * with the shop's name and all numbers of the card and member changed. It was
 * first read as 247.80 and then as 47, with a payee made of noise.
 */

const day = (iso?: string) => iso?.slice(0, 10);

describe("a till receipt on a patterned table", () => {
  it("is read in full from pieces in any order", () => {
    // Labels first, then the figures.
    const piece = (
      text: string,
      x: number,
      y: number,
      width: number,
      height = 34,
    ) => ({
      text,
      left: { x, y },
      right: { x: x + width, y: y + width * 0.03 },
      height,
    });
    const rows = rowsFromPhoto([
      piece("HARBOUR", 550, 1905, 510, 70),
      piece("SUBTOTAL", 540, 1583, 150),
      piece("TAX", 540, 1541, 65),
      piece("****", 450, 1497, 80),
      piece("TOTAL", 540, 1500, 95),
      piece("AMOUNT: $47.62", 415, 1210, 255),
      piece("43.99", 940, 1595, 95),
      piece("3.63", 955, 1553, 80),
      piece("47.62", 932, 1511, 125),
      piece("A 8.25 % TAX RATE", 437, 1035, 310),
      piece("TOTAL TAX", 437, 1000, 170),
      piece("3.63", 965, 1050, 75),
      piece("3.63", 965, 1015, 75),
      piece("TOTAL NUMBER OF ITEMS SOLD =", 418, 955, 503),
      piece("INSTANT SAVINGS", 418, 918, 280),
      piece("$ 11.00", 897, 932, 122),
      piece("12/26/2026 11:53", 415, 875, 300),
    ]);
    expect(rows).toContain("****  TOTAL  47.62");
    expect(rows).toContain("SUBTOTAL  43.99");

    const fields = extractBillFields(rows.join("\n"), { dateOrder: "DMY" });
    expect(fields.amount).toMatchObject({ value: 47.62, confidence: "high" });
    expect(day(fields.date?.value)).toBe("2026-12-26");
    expect(fields.date?.confidence).toBe("high");
    expect(fields.payee?.value).toBe("HARBOUR");
  });

  it("corrects a misread total from the subtotal and a tax printed twice", () => {
    // What a weaker reader made of the same photo.
    const fields = extractBillFields(
      `I HARBOUR
SUBTOTAL 43.99
TAX JS 3.63
»xxx TOTAL 41.67]
APPROVED - Purchase
AMOUNT: $47.62
| Visa 47.62
CHANGE 0.00
A 8.25 % TAX RATE 3.63
TOTAL TAX 3.63
| TOTAL NUMBER OF ITEMS SOLD = 1
| INSTANT SAVINGS $ 11.00
12/26/2026 11:53 1097 4 81 23`,
    );
    expect(fields.amount).toMatchObject({ value: 47.62, confidence: "high" });
    expect(fields.payee?.value).toBe("HARBOUR");
  });

  it("asks about a total with a digit missing instead of trusting it", () => {
    expect(extractBillFields("Kiosk\nTOTAL 247.8").amount).toMatchObject({
      value: 247.8,
      confidence: "low",
    });
  });

  it.each([
    ["TOTAL 38.000\nCASH 50.000", 38000],
    ["Total 1,565,938", 1565938],
    ["TOTAL 20  000\nCASH 100,000\nCHANGE 80,000", 20000],
  ])("reads whole thousands: %s", (text, value) => {
    expect(extractBillFields(`Warung\n${text}`).amount?.value).toBe(value);
  });

  it("never takes the cash handed over for the total", () => {
    const { amount } = extractBillFields(
      "Kiosk\nTea 3.50\nTOTAL\nCASH 20.00\nCHANGE 16.50",
    );
    expect(amount?.value).not.toBe(20);
  });

  it("takes the plain total when only the tax included is named beside it", () => {
    expect(
      extractBillFields("Kiosk\nTOTAL 58,000\nTotal tax included 5,272").amount
        ?.value,
    ).toBe(58000);
  });

  it("asks about a subtotal when the bill shows no total", () => {
    expect(
      extractBillFields("Kiosk\nTea 3.50\nSUBTOTAL 3.50").amount,
    ).toMatchObject({ value: 3.5, confidence: "low" });
  });
});
