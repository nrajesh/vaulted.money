import { describe, expect, it } from "vitest";
import { parseRobustDate, resolveDateFormat } from "./importUtils";
import { parseImportedData } from "./csvUtils";

const day = (iso: string | null) => {
  const d = new Date(iso!);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const config = {
  currency: "EUR",
  decimalSeparator: "," as const,
  dateFormat: "auto",
  delimiter: ";",
  importMode: "append" as const,
  expenseSign: "negative" as const,
};

describe("auto-detected dates", () => {
  it("reads day first when both numbers could be a month", () => {
    expect(day(parseRobustDate("12/11/2026", "auto"))).toBe("2026-11-12");
    expect(day(parseRobustDate("05-03-2026", "auto"))).toBe("2026-3-5");
    expect(day(parseRobustDate("05.03.2026", "auto"))).toBe("2026-3-5");
  });

  it("still reads a month-first date that cannot be day first", () => {
    expect(day(parseRobustDate("11/29/2026", "auto"))).toBe("2026-11-29");
  });

  it("keeps year-first dates", () => {
    expect(day(parseRobustDate("2026-11-12", "auto"))).toBe("2026-11-12");
  });

  it("decides the order once for a whole file", () => {
    expect(resolveDateFormat(["01/02/2026", "11/29/2026"], "auto")).toBe(
      "M/d/yyyy",
    );
    expect(resolveDateFormat(["01/02/2026", "29/11/2026"], "auto")).toBe(
      "auto",
    );
    expect(resolveDateFormat(["11/29/2026"], "d/M/yyyy")).toBe("d/M/yyyy");
  });

  it("reads every row of a month-first file the same way", () => {
    const rows = parseImportedData(
      [
        { Date: "01/02/2026", Amount: "-1", Account: "A", Vendor: "B" },
        { Date: "11/29/2026", Amount: "-1", Account: "A", Vendor: "B" },
      ],
      config,
      "EUR",
    );
    expect(rows.map((r) => day(r.date))).toEqual(["2026-1-2", "2026-11-29"]);
  });
});
