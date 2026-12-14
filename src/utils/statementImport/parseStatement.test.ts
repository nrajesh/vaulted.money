import { describe, expect, it } from "vitest";
import type { PlacedText } from "@/utils/billScan/readBillText";
import { parseStatement, payeeFromDescription } from "./parseStatement";
import { alreadyInAccount } from "./saveStatementRows";

/** One line of a page: [text, x] cells at height y. */
const line = (y: number, ...cells: [string, number][]): PlacedText[] =>
  cells.map(([text, x]) => ({ text, x, y, height: 8 }));

describe("parseStatement", () => {
  // Withdrawal and Deposit columns with a running balance, the payee's name
  // just above the dated line and the rest of the description below it,
  // and the heading split over three lines.
  const columns: PlacedText[][] = [
    [
      ...line(800, ["Statement of account for the period", 60]),
      ...line(
        760,
        ["Transaction", 60],
        ["Withdrawal", 399],
        ["Deposit", 474],
        ["Balance", 532],
      ),
      ...line(
        750,
        ["S No.", 24],
        ["Cheque Number", 122],
        ["Transaction Remarks", 247],
      ),
      ...line(
        740,
        ["Date", 74],
        ["Amount (INR)", 396],
        ["Amount (INR)", 462],
        ["(INR)", 538],
      ),
      ...line(722, ["Credit trxn", 192]),
      ...line(
        712,
        ["1", 30],
        ["12.09.2026", 61],
        ["5,325.00", 488],
        ["1,26,304.46", 531],
      ),
      ...line(702, ["Interest on deposit", 192]),
      ...line(682, ["CORNER BAKERY", 192]),
      ...line(
        672,
        ["2", 30],
        ["12.09.2026", 61],
        ["516.17", 427],
        ["1,25,788.29", 531],
      ),
      ...line(662, ["UPI/CORNER BAKERY/XXbake@okbank/662173493959", 192]),
      ...line(652, ["BANK/ICIaadcc92362914808a371d", 192]),
      ...line(632, ["NACH trxn", 192]),
      ...line(
        622,
        ["3", 30],
        ["17.09.2026", 61],
        ["25.00", 498],
        ["1,25,813.29", 531],
      ),
      ...line(612, ["ACH/RIVERSIDE POWER CO/1179981", 192]),
      ...line(100, ["Never share your passwords with anyone.", 105]),
    ],
    [
      ...line(820, ["2", 418]),
      ...line(
        760,
        ["Transaction", 60],
        ["Withdrawal", 399],
        ["Deposit", 474],
        ["Balance", 532],
      ),
      ...line(722, ["Lantern Pla", 192]),
      ...line(
        712,
        ["4", 30],
        ["19.09.2026", 61],
        ["499.00", 427],
        ["1,25,314.29", 531],
      ),
      ...line(702, ["UPI/Lantern", 192]),
      ...line(692, ["Pla/XXhypg@paybank/UPI/634662234583", 192]),
    ],
  ];

  it("reads every row, in or out from the balance, across pages", () => {
    const rows = parseStatement(columns, { dateOrder: "DMY" });
    expect(rows.map((r) => [r.date.slice(0, 10), r.amount, r.payee])).toEqual([
      ["2026-09-12", 5325, "Interest on deposit"],
      ["2026-09-12", -516.17, "CORNER BAKERY"],
      ["2026-09-17", 25, "RIVERSIDE POWER CO"],
      ["2026-09-19", -499, "Lantern Pla"],
    ]);
    expect(rows.every((r) => r.signSure)).toBe(true);
    expect(rows[1].description).toContain("UPI/CORNER BAKERY");
    // Headings, page numbers and the footer are no one's description.
    expect(rows.map((r) => r.description).join(" ")).not.toMatch(
      /Cheque Number|Amount \(INR\)|Never share/,
    );
  });

  it("takes the sign from the column when the first row has no row before it", () => {
    const [first] = parseStatement(columns, { dateOrder: "DMY" });
    expect(first.amount).toBe(5325);
  });

  it("reads newest-first statements with one amount column", () => {
    const pages = [
      [
        ...line(
          700,
          ["Date", 20],
          ["Description", 100],
          ["Amount", 300],
          ["Balance", 400],
        ),
        ...line(
          680,
          ["2026-03-05", 20],
          ["Card payment Green Grocer", 100],
          ["42.50", 300],
          ["957.50", 400],
        ),
        ...line(
          670,
          ["2026-03-04", 20],
          ["Salary Example Ltd", 100],
          ["1,000.00", 300],
          ["1,000.00", 400],
        ),
        ...line(
          660,
          ["2026-03-01", 20],
          ["Opening balance", 100],
          ["0.00", 300],
          ["0.00", 400],
        ),
      ],
    ];
    const rows = parseStatement(pages);
    expect(rows.map((r) => [r.date.slice(0, 10), r.amount])).toEqual([
      ["2026-03-05", -42.5],
      ["2026-03-04", 1000],
    ]);
  });

  it("breaks a tie between oldest-first and newest-first with the dates", () => {
    // Newest first, two equal payments: the balances fit both orders.
    const pages = [
      [
        ...line(
          680,
          ["2026-03-06", 20],
          ["Tea", 100],
          ["5.00", 300],
          ["90.00", 400],
        ),
        ...line(
          670,
          ["2026-03-05", 20],
          ["Tea", 100],
          ["5.00", 300],
          ["95.00", 400],
        ),
        ...line(
          660,
          ["2026-03-04", 20],
          ["Tea", 100],
          ["5.00", 300],
          ["100.00", 400],
        ),
      ],
    ];
    const rows = parseStatement(pages);
    expect(rows.map((r) => r.amount)).toEqual([-5, -5, -5]);
  });

  it("trusts a printed Dr/Cr over the balance and says what decided", () => {
    // A card statement: the balance is money owed, so it rises with a purchase.
    const pages = [
      [
        ...line(
          680,
          ["2026-03-01", 20],
          ["Opening balance", 100],
          ["0.00", 300],
          ["100.00", 400],
        ),
        ...line(
          670,
          ["2026-03-02", 20],
          ["Shoe Shop", 100],
          ["40.00 Dr", 300],
          ["140.00", 400],
        ),
        ...line(
          660,
          ["2026-03-03", 20],
          ["Book Nook", 100],
          ["10.00", 300],
          ["150.00", 400],
        ),
      ],
    ];
    const rows = parseStatement(pages);
    expect(rows.map((r) => [r.amount, r.signFrom])).toEqual([
      [-40, "marker"],
      [10, "balance"],
    ]);
  });

  it("guesses nothing when balances and dates both fit either order", () => {
    const pages = [
      [
        ...line(
          680,
          ["2026-03-06", 20],
          ["Tea", 100],
          ["5.00", 300],
          ["90.00", 400],
        ),
        ...line(
          670,
          ["2026-03-06", 20],
          ["Tea", 100],
          ["5.00", 300],
          ["95.00", 400],
        ),
      ],
    ];
    const rows = parseStatement(pages);
    expect(rows.every((r) => !r.signSure)).toBe(true);
  });

  it("uses Dr/Cr and minus signs when there is no balance", () => {
    const pages = [
      [
        ...line(680, ["03/02/2026", 20], ["Coffee Cart", 100], ["4,50-", 300]),
        ...line(
          670,
          ["04/02/2026", 20],
          ["Refund Shoe Shop", 100],
          ["20,00 Cr", 300],
        ),
        ...line(660, ["05/02/2026", 20], ["Rent", 100], ["800,00 Dr", 300]),
        ...line(650, ["06/02/2026", 20], ["Mystery", 100], ["9,99", 300]),
      ],
    ];
    const rows = parseStatement(pages, { dateOrder: "DMY" });
    expect(rows.map((r) => [r.amount, r.signSure])).toEqual([
      [-4.5, true],
      [20, true],
      [-800, true],
      [-9.99, false],
    ]);
  });

  it("settles day or month from the whole statement", () => {
    const pages = [
      [
        ...line(680, ["02/11/2026", 20], ["Bakery", 100], ["4.50-", 300]),
        ...line(670, ["20/11/2026", 20], ["Shoe Shop", 100], ["20.00-", 300]),
      ],
    ];
    // The person's own order is month first, but 20/11 can only be day first.
    const rows = parseStatement(pages, { dateOrder: "MDY" });
    expect(rows.map((r) => [r.date.slice(0, 10), r.dateUnclear])).toEqual([
      ["2026-11-02", false],
      ["2026-11-20", false],
    ]);
  });

  it("finds nothing in a page without dated money rows", () => {
    expect(
      parseStatement([line(700, ["Dear customer, thank you.", 20])]),
    ).toEqual([]);
  });
});

describe("payeeFromDescription", () => {
  it("takes the name after a payment code and skips handles", () => {
    expect(
      payeeFromDescription(["UPI/Tea Stall/XX12@okbank/UPI/123456789"]),
    ).toBe("Tea Stall");
    expect(payeeFromDescription(["NEFT-HDFC000123456-ACME TRADERS-REF"])).toBe(
      "ACME TRADERS",
    );
    expect(payeeFromDescription(["Card payment City Bikes 1234567890"])).toBe(
      "Card payment City Bikes",
    );
  });
});

describe("alreadyInAccount", () => {
  it("matches each existing transaction to one row only", () => {
    const found = alreadyInAccount(
      [
        { index: 0, date: "2026-03-05", amount: -4 },
        { index: 1, date: "2026-03-05", amount: -4 },
        { index: 2, date: "2026-03-06", amount: -4 },
      ],
      [
        { account: "Current", date: "2026-03-05", amount: -4 },
        { account: "Savings", date: "2026-03-06", amount: -4 },
      ],
      "Current",
    );
    expect([...found]).toEqual([0]);
  });
});
