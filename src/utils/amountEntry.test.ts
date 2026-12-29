import { describe, expect, it } from "vitest";
import {
  currencyDecimals,
  pasteAmount,
  readAmount,
  roundTo,
  typeAmount,
  workOut,
  writeAmount,
  type EntryRules,
} from "./amountEntry";

const plain: EntryRules = { mark: ".", decimals: 2, fill: false };
const filling: EntryRules = { mark: ",", decimals: 2, fill: true };

describe("currencyDecimals", () => {
  it.each([
    ["EUR", 2],
    ["JPY", 0],
    ["KWD", 3],
    ["MYOWN", 2],
    [undefined, 2],
  ])("%s has %i", (code, decimals) => {
    expect(currencyDecimals(code)).toBe(decimals);
  });
});

describe("readAmount", () => {
  it.each([
    // text, mark, decimals, value
    ["12.5", ".", 2, 12.5],
    ["12,5", ".", 2, 12.5],
    ["12,5", ",", 2, 12.5],
    ["1,234.50", ".", 2, 1234.5],
    ["1.234,50", ".", 2, 1234.5],
    ["1.234.567", ",", 2, 1234567],
    ["1,234", ".", 2, 1234],
    ["1,234", ",", 2, 1234],
    ["1.234", ",", 2, 1234],
    ["0,125", ",", 2, 0.125],
    ["1.234", ".", 3, 1.234],
    ["1,234", ".", 3, 1234],
    ["1,234", ",", 3, 1.234],
    ["1.234", ".", 0, 1234],
    [".5", ".", 2, 0.5],
    ["5.", ".", 2, 5],
  ] as const)("%s with a %s and %i decimals is %f", (text, mark, d, value) => {
    expect(readAmount(text, { mark, decimals: d })).toBe(value);
  });

  it.each(["12.50.5", "12,50,5", "29.12.2026", "1,234.50.5", "1.234,567,8"])(
    "is nothing when the marks make no amount: %s",
    (text) => {
      expect(readAmount(text, plain)).toBeNull();
    },
  );

  it.each([
    ["12,34,567", 1234567],
    ["1,23,456.50", 123456.5],
    ["1,234,567.89", 1234567.89],
  ])("reads grouping as written in India and elsewhere: %s", (text, value) => {
    expect(readAmount(text, plain)).toBe(value);
  });

  it("is nothing without a digit", () => {
    expect(readAmount(".", plain)).toBeNull();
  });
});

describe("roundTo", () => {
  it.each([
    [1.005, 2, 1.01],
    [-1.005, 2, -1.01],
    [10 / 3, 2, 3.33],
    [0.0000001, 2, 0],
    [0.3 - 0.1 - 0.2, 2, 0],
    [1e21, 2, 1e21],
    [2.5, 0, 3],
  ])("%f to %i places", (value, places, expected) => {
    // A huge value, written with an exponent, cannot be shifted: left alone.
    expect(roundTo(value, places)).toBe(expected);
  });
});

describe("workOut", () => {
  it.each([
    ["12.50+8.20", 20.7],
    ["2+3×4-1", 13],
    ["90÷4", 22.5],
    ["10÷3", 3.33],
    ["0.1+0.2", 0.3],
    ["0.3-0.1-0.2", 0],
    ["12+", 12],
    ["5-8", -3],
    ["-5+2", -3],
  ])("%s is %f", (text, value) => {
    expect(workOut(text, plain).value).toBe(value);
  });

  it("knows a sum from an amount, also while it is unfinished", () => {
    expect(workOut("12.50", plain).isSum).toBe(false);
    expect(workOut("12.50+", plain).isSum).toBe(false);
    expect(workOut("12.50+8", plain).isSum).toBe(true);
    expect(workOut("", plain).value).toBeNull();
  });

  it.each(["12.50.5", "5+12.50.5", "12.50.5×2"])(
    "gives no amount when a number in it cannot be read: %s",
    (text) => {
      expect(workOut(text, plain)).toMatchObject({
        value: null,
        unreadable: true,
      });
    },
  );

  it("gives no amount when dividing by zero", () => {
    expect(workOut("5÷0", plain)).toMatchObject({
      value: null,
      dividedByZero: true,
    });
  });
});

describe("typing with the decimals filled in", () => {
  it.each([
    ["5", "0,05", 0.05],
    ["0,056", "0,56", 0.56],
    ["1234", "12,34", 12.34],
    ["12345678", "123.456,78", 123456.78],
    ["12,34×3", "12,34×3", 37.02],
    ["12,34×1,5", "12,34×1,5", 18.51],
    ["12,34+50", "12,34+0,50", 12.84],
    ["", "", null],
  ])("%s shows %s", (typed, shown, value) => {
    expect(typeAmount(typed, filling)).toBe(shown);
    expect(workOut(shown, filling).value).toBe(value);
  });

  it("follows the number of decimals", () => {
    const yen = { ...filling, decimals: 0 };
    expect(typeAmount("1234", yen)).toBe("1.234");
    expect(workOut("1.234", yen).value).toBe(1234);
    const dinar = { ...filling, decimals: 3 };
    expect(typeAmount("1234", dinar)).toBe("1,234");
    expect(workOut("1,234", dinar).value).toBe(1.234);
  });
});

describe("pasting keeps the value", () => {
  it.each([
    ["1.234,50", "1.234,50"],
    ["1,234.50", "1.234,50"],
    ["€ 1 234,50", "1.234,50"],
    ["12", "12,00"],
    ["-45.20", "45,20"],
    ["12.50 + 8", "12,50+8,00"],
    ["nothing", ""],
  ])("%s with the decimals filled in", (text, shown) => {
    expect(pasteAmount(text, filling)).toBe(shown);
  });

  it("keeps the sign where an amount can be negative", () => {
    expect(pasteAmount("\u2212 1,250.00", { ...plain, negative: true })).toBe(
      "-1250",
    );
  });
});

describe("writeAmount", () => {
  it("writes whole and broken amounts with the device's mark", () => {
    expect(writeAmount(1234, plain)).toBe("1234");
    expect(writeAmount(12.5, plain)).toBe("12.50");
    expect(writeAmount(-12.5, { ...plain, mark: "," })).toBe("-12,50");
    expect(writeAmount(1234.5, filling)).toBe("1.234,50");
  });
});
