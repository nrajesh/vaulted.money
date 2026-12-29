import { describe, expect, it } from "vitest";
import {
  detectDecimalSeparator,
  extractBillFields,
  matchPayee,
} from "./extractBillFields";

const day = (iso?: string) => iso?.slice(0, 10);

const cases = [
  {
    name: "Dutch supermarket",
    text: `Groenhuis Supermarkt
Kerkstraat 12, Utrecht
Melk 1,29
Brood 2,49
Kaas 1.234,50
Subtotaal 1.238,28
BTW 9% 102,24
Totaal te betalen 1.238,28
Datum: 03-04-2026 14:22`,
    options: { dateOrder: "DMY" as const },
    amount: 1238.28,
    separator: ",",
    date: "2026-04-03",
    payee: "Groenhuis Supermarkt",
  },
  {
    name: "US diner with tax and tip",
    text: `Maple Street Diner
03/04/2026
Burger 12.50
Fries 4.25
Subtotal 16.75
Tax 1.47
Tip 3.00
TOTAL $21.22`,
    options: { dateOrder: "MDY" as const },
    amount: 21.22,
    separator: ".",
    date: "2026-03-04",
  },
  {
    name: "Indian bill with lakh grouping",
    text: `Shanti Electronics
Invoice
Date: 15/08/2026
Television 1,23,456.00
GST 22,222.08
Grand Total 1,45,678.08`,
    options: {},
    amount: 145678.08,
    separator: ".",
    date: "2026-08-15",
  },
  {
    name: "Spanish ticket with month name",
    text: `Panadería Lucero
Fecha: 7 de marzo 2026
Barra 1,20
Café 1,80
TOTAL A PAGAR 3,00 €`,
    options: {},
    amount: 3,
    separator: ",",
    date: "2026-03-07",
  },
  {
    name: "German receipt, total on the next line",
    text: `Bäckerei Sonnenkorn
Datum 12.11.2026
Brötchen 0,45
Kuchen 2,90
MwSt 7% 0,22
Summe
3,35`,
    options: {},
    amount: 3.35,
    separator: ",",
    date: "2026-11-12",
  },
  {
    name: "Chinese receipt",
    text: `青山便利店
2026年3月1日
牛奶 12.50
面包 8.00
合计 20.50`,
    options: {},
    amount: 20.5,
    separator: ".",
    date: "2026-03-01",
    payee: "青山便利店",
  },
];

describe("extractBillFields", () => {
  it.each(cases)("$name", (c) => {
    const fields = extractBillFields(c.text, c.options);
    expect(fields.amount?.value).toBeCloseTo(c.amount, 2);
    expect(fields.amount?.confidence).toBe("high");
    expect(fields.decimalSeparator).toBe(c.separator);
    expect(day(fields.date?.value)).toBe(c.date);
    if (c.payee) expect(fields.payee?.value).toBe(c.payee);
  });

  it("the ledger's date order settles 03/04, and says it was unsure", () => {
    const text = "Shop\n03/04/2026\nTotal 5.00";
    const dmy = extractBillFields(text, { dateOrder: "DMY" }).date;
    const mdy = extractBillFields(text, { dateOrder: "MDY" }).date;
    expect(day(dmy?.value)).toBe("2026-04-03");
    expect(day(mdy?.value)).toBe("2026-03-04");
    expect(dmy?.confidence).toBe("low");
    // 25/04 can only be day first, whatever the ledger says.
    expect(
      day(extractBillFields("25/04/2026", { dateOrder: "MDY" }).date?.value),
    ).toBe("2026-04-25");
  });

  it("flags 1,234 when the bill gives no other hint", () => {
    const amount = extractBillFields("Shop\nTotal 1,234").amount;
    expect(amount?.ambiguous).toBe(true);
    expect(amount?.confidence).toBe("low");
  });

  it("without a total line, guesses the largest amount and says so", () => {
    const amount = extractBillFields("Shop\nA 2.50\nB 7.25\nC 1.00").amount;
    expect(amount).toMatchObject({ value: 7.25, confidence: "low" });
  });

  it("matches an existing payee despite scanning typos; a new one is flagged", () => {
    expect(
      matchPayee("GROENHUlS SUPERMARKT 0123", ["Groenhuis Supermarkt"]),
    ).toBe("Groenhuis Supermarkt");
    const known = extractBillFields("ACME STORE #42\nTotal 3.00", {
      payees: ["Acme Store"],
    }).payee;
    expect(known).toMatchObject({ value: "Acme Store", isNew: false });
    const fresh = extractBillFields("Corner Kiosk\nTotal 3.00").payee;
    expect(fresh).toMatchObject({ value: "Corner Kiosk", isNew: true });
  });

  it("reads the separator from the document, not the language", () => {
    expect(detectDecimalSeparator("12,50\n3,00\n1.00")).toBe(",");
    expect(detectDecimalSeparator("1,23,456.78")).toBe(".");
    expect(detectDecimalSeparator("no amounts")).toBeUndefined();
  });

  it("a misread total is not replaced by the VAT base or the cash handed over", () => {
    // A crumpled till receipt as OCR returns it: the big "Totaal" figure is
    // garbled, "Totaal prijsvoordeel" (savings) has no readable figure and
    // is followed by the VAT line, and the cash handed over is the largest.
    const text = [
      "1 BATH MAT GREEN 12,99 12,99",
      "Nettoprijs 109,00 109,00",
      "Subtotaal: 134,98",
      "Ingeleverde punten -3,86",
      "3 Totaal cob 1S",
      "Contant 150,00",
      "Terug 18,90",
      "Totaal prissvoordeel TAO",
      "BIV 21,00 % over 108,36 = 22,76",
      "TOT. OMZET TOT.BTW",
      "131,12 22,76",
      "Ticket 7085 dd. 14-12-2026 17:02:34",
    ].join("\n");
    const fields = extractBillFields(text);
    expect(fields.amount?.value).toBe(131.12);
    expect(fields.amount?.confidence).toBe("low");
  });

  it("keeps a space-grouped thousand but splits two columns", () => {
    expect(extractBillFields("Totaal 1 250,00").amount?.value).toBe(1250);
  });

  it("keeps a grouped whole total on a bill that writes cents", () => {
    expect(
      extractBillFields("Coffee 3.50\nTotal 1,234\nTax 12.40").amount?.value,
    ).toBe(1234);
  });

  it("still reads TOTAL alone on its line with the amount below", () => {
    expect(extractBillFields("Coffee 3.50\nTOTAL\n3.50").amount?.value).toBe(
      3.5,
    );
  });

  it("returns nothing it cannot read", () => {
    expect(extractBillFields("")).toMatchObject({
      amount: undefined,
      date: undefined,
      payee: undefined,
    });
  });
});

describe("transfer confirmations and phone screenshots", () => {
  const confirmation = [
    "15:38 4 wI=",
    "◀ Files",
    "go dutch | In partnership with swan",
    "Transaction confirmation",
    "Execution date 8/4/2026",
    "Type SEPA Instant Credit Transfer sent",
    "Amount 0.01 EUR",
    "Creditor's account number NL48 CITI 2032 3290 26",
    "registered with a capital of 951,164.50 Euros",
  ].join("\n");

  it("reads the Amount line instead of the largest figure", () => {
    const fields = extractBillFields(confirmation);
    expect(fields.amount?.value).toBe(0.01);
    expect(fields.amount?.confidence).toBe("high");
  });

  it("never takes a status bar as the payee", () => {
    const payee = extractBillFields(confirmation).payee?.value;
    expect(payee).not.toMatch(/15:38/);
    expect(payee).not.toBe("4 wI=");
  });
});

describe("bank transfer receipts", () => {
  const receipt = [
    "Bank",
    "E-Receipt",
    "Transaction Reference Number IN12634168065280",
    "Transaction Type NEFT",
    "Date of Transaction 2026-12-07-T-15:10:02",
    "From Bank Account 035001005075-ALEX G",
    "Payment/Payee 50100236960300-Jordan",
    "Transaction Amount(Rs.) 148000.0",
    "Remarks AdvanceReturn",
  ].join("\n");

  it("reads the amount, date and labelled payee", () => {
    const fields = extractBillFields(receipt);
    expect(fields.amount?.value).toBe(148000);
    expect(fields.date?.value.slice(0, 10)).toBe("2026-12-07");
    expect(fields.payee?.value).toBe("Jordan");
  });

  it("takes the creditor's name on a SEPA confirmation", () => {
    const fields = extractBillFields(
      "Transaction confirmation\nAmount 0.01 EUR\nCreditor's name Example Payments\n",
    );
    expect(fields.payee?.value).toBe("Example Payments");
  });
});

describe("figures without a total line", () => {
  it("prefers a figure beside a currency over a larger bare number", () => {
    const fields = extractBillFields("Order 123456.78\nCard  € 42.50\nThanks");
    expect(fields.amount?.value).toBe(42.5);
    expect(fields.amount?.confidence).toBe("low");
  });
});

describe("currency beside its own figure", () => {
  it("ties the currency to the amount, not to an account number", () => {
    expect(
      extractBillFields("Account 123456 card €42\nThanks").amount?.value,
    ).toBe(42);
  });
});

describe("totals that include tax, and damaged decimal marks", () => {
  it.each(["18.70", "18.10"])(
    "reads %s on a comma-decimal receipt as a decimal",
    (total) => {
      const fields = extractBillFields(`Winkel
Appels 2,00
Kaas 7,80
Totaal ${total}
Contant 20,00`);

      expect(fields.amount?.value).toBe(Number(total));
    },
  );

  it.each([
    ["Dutch", "Totaal excl. btw 6,07", "btw 1,27", "Totaal (incl. btw) 7,34"],
    ["English", "Total excl. VAT 6.07", "VAT 1.27", "Total incl. VAT 7.34"],
    ["German", "Gesamt netto 6,07", "MwSt 1,27", "Gesamt inkl. MwSt 7,34"],
    ["French", "Total HT 6,07", "TVA 1,27", "Total TTC 7,34"],
    ["gross first", "Total incl. tax 7.34", "Tax 1.27", "Total excl. tax 6.07"],
  ])("takes the figure with tax on a %s invoice", (_, ...lines) => {
    const fields = extractBillFields(["Energie BV", ...lines].join("\n"));

    expect(fields.amount).toMatchObject({ value: 7.34, confidence: "high" });
  });
});

describe("invoices", () => {
  it("takes the company that sent it, not the customer or a heading line", () => {
    const fields = extractBillFields(
      [
        "Original for recipient",
        "Bill to:",
        "Jan de Vries Consulting BV",
        "Dorpsstraat 1",
        "Northwind Heating B.V.",
        "Total 121,00",
      ].join("\n"),
    );
    expect(fields.payee?.value).toBe("Northwind Heating B.V.");
  });

  it("does not take a customer's name for the payee", () => {
    const fields = extractBillFields(
      ["INVOICE", "Billed to", "Jane Roe", "Acme Cleaning", "Total 10.00"].join(
        "\n",
      ),
    );
    expect(fields.payee?.value).toBe("Acme Cleaning");
  });

  it("prefers subtotal plus tax over a total that does not add up", () => {
    const fields = extractBillFields(
      [
        "Acme Ltd",
        "Subtotal 100,00",
        "VAT 21,00",
        "Total 100,00",
        "Pay 121,00",
      ].join("\n"),
    );
    expect(fields.amount?.value).toBe(121);
  });
});

describe("bills in a currency with three decimals", () => {
  const amountOf = (text: string, currency?: string) =>
    extractBillFields(text, { currency }).amount;

  it.each([
    ["Coffee 1.250\nCake 2.000\nTotal KWD 3.250", 3.25],
    ["Item 1.750\nTotal 12.500 KD", 12.5],
    ["Sofa 1,234.500\nLamp 10.250\nTotal BHD 1,244.750", 1244.75],
    ["Rent 1234.500\nTotal OMR 1234.500", 1234.5],
    ["Café 3,200\nTotal 1.003,200 TND", 1003.2],
  ])("reads %j", (text, value) => {
    expect(amountOf(text)).toMatchObject({ value, confidence: "high" });
  });

  it("checks the total against subtotal plus tax to the last digit", () => {
    const text = "Subtotal 10.125\nVAT 5% 0.506\nTotal BHD 10.631";
    expect(amountOf(text)).toMatchObject({ value: 10.631, confidence: "high" });
  });

  it("asks about a comma that may be a misread dot", () => {
    const text = "Tea 1.250\nBread 0.500\nTotal KWD 12,500";
    expect(amountOf(text)).toMatchObject({ confidence: "low" });
  });

  it.each([
    "Plank KD 1200\nTotal EUR 38.000",
    "Plank 1200 KD\nTotal 38.000 CHF",
    "Plank KD 1200\nTotal Rp 38.000",
    "Plank KD 1200\nTotal 38.000",
  ])("does not take a product code KD for dinar: %j", (text) => {
    expect(amountOf(text)?.value).toBe(38000);
  });

  it("reads a KD bill with whole prices by the ledger's currency", () => {
    expect(amountOf("Tea KD 2\nTotal 12.500", "KWD")?.value).toBe(12.5);
  });

  it("does not take a product code for a currency", () => {
    const text = "Plank KD 1200\nTotal € 38.000";
    expect(amountOf(text)?.value).toBe(38000);
  });

  it("goes by the ledger's currency only when the bill names none", () => {
    expect(amountOf("Tea 1.250\nTotal 12.500", "KWD")?.value).toBe(12.5);
    expect(amountOf("Tea 1.250\nTotal 12.500")?.value).toBe(12500);
    expect(amountOf("Tee 2,50\nTotal € 12.500,00", "KWD")?.value).toBe(12500);
  });
});
