import { describe, expect, it } from "vitest";
import {
  guessAccountType,
  accountsCsv,
  readAccountCsvRows,
  resolveAccountCsvColumns,
  resolveAmountDecimalSeparator,
} from "./accountCsvImport";

describe("resolveAmountDecimalSeparator", () => {
  it("reads European files as comma decimals", () => {
    expect(
      resolveAmountDecimalSeparator(["3.697,61", "1.300,00", "0,00"]),
    ).toBe(",");
    expect(resolveAmountDecimalSeparator(["-111,97", "25,90"])).toBe(",");
  });
  it("reads US files as dot decimals", () => {
    expect(resolveAmountDecimalSeparator(["1,234.56", "12.50"])).toBe(".");
  });
  it("cannot tell from whole numbers", () => {
    expect(resolveAmountDecimalSeparator(["1500", "0"])).toBeUndefined();
  });
});

describe("resolveAccountCsvColumns", () => {
  it("matches the export's headers", () => {
    expect(
      resolveAccountCsvColumns([
        "Account Name",
        "Currency",
        "Starting Balance",
        "Remarks",
      ]),
    ).toEqual({
      name: "Account Name",
      currency: "Currency",
      startingBalance: "Starting Balance",
      remarks: "Remarks",
    });
  });
  it("matches other names, ignoring case and punctuation", () => {
    expect(
      resolveAccountCsvColumns([
        "account_name",
        "CCY",
        "Opening balance",
        "Notes",
        "Account Type",
        "Group",
      ]),
    ).toEqual({
      name: "account_name",
      currency: "CCY",
      startingBalance: "Opening balance",
      remarks: "Notes",
      type: "Account Type",
      group: "Group",
    });
  });
});

describe("guessAccountType", () => {
  it("uses a group that names a type", () => {
    expect(guessAccountType("BND Spaardeposito", "Savings")).toBe("Savings");
    expect(guessAccountType("Bitvavo", "Investments")).toBe("Investment");
  });
  it("falls back to the name", () => {
    expect(guessAccountType("ABN Amro CC", "Primary")).toBe("Credit Card");
    expect(guessAccountType("Home Loan 1", "Debt")).toBe("Other");
    expect(guessAccountType("Money Market Fund EUR", "Revolut")).toBe(
      "Investment",
    );
    expect(guessAccountType("Everyday", "Primary")).toBe("Checking");
  });
});

describe("readAccountCsvRows", () => {
  it("prefers a type column, skips nameless rows and keeps remarks as written", () => {
    const { accounts, skipped } = readAccountCsvRows(
      [
        {
          Name: "Pot",
          Type: "savings",
          Group: "Primary",
          Balance: "1.234,50",
          Notes: "a\nb",
        },
        { Name: "", Type: "", Group: "", Balance: "Approx", Notes: "" },
      ],
      ["Name", "Type", "Group", "Balance", "Notes"],
    );
    expect(skipped).toBe(1);
    expect(accounts).toEqual([
      {
        name: "Pot",
        currency: undefined,
        startingBalance: 1234.5,
        remarks: "a\nb",
        type: "Savings",
      },
    ]);
  });
  it("throws without a name column", () => {
    expect(() => readAccountCsvRows([], ["Currency"])).toThrow(/account name/);
  });
});

describe("the Hidden column", () => {
  it("brings an exported hidden account back hidden", () => {
    const { accounts } = readAccountCsvRows(
      [
        { "Account Name": "Old", Hidden: "yes" },
        { "Account Name": "Main", Hidden: "" },
      ],
      ["Account Name", "Hidden"],
    );
    expect(accounts.map((a) => !!a.hidden)).toEqual([true, false]);
  });
});

describe("exporting accounts", () => {
  it("writes a file that reads back with type, notes and hidden", () => {
    const [header, row] = accountsCsv([
      {
        name: 'My "old" pot',
        currency: "EUR",
        starting_balance: 5,
        type: "Savings",
        remarks: "Holiday",
        hidden: true,
        closed: true,
        min_balance: -50,
      },
    ]).split("\n");
    expect(header).toBe(
      "Account Name,Currency,Starting Balance,Remarks,Hidden,Type,Closed,Warn Below",
    );
    expect(row).toBe('"My ""old"" pot",EUR,5,"Holiday",yes,Savings,yes,-50');
  });

  it("reads Closed and Warn Below back, and leaves an empty limit unset", () => {
    const { accounts } = readAccountCsvRows(
      [
        { "Account Name": "Old", Closed: "yes", "Warn Below": "-50" },
        { "Account Name": "Main", Closed: "", "Warn Below": "" },
      ],
      ["Account Name", "Closed", "Warn Below"],
    );
    expect(accounts[0]).toMatchObject({ closed: true, minBalance: -50 });
    expect(accounts[1].closed).toBeFalsy();
    expect(accounts[1].minBalance).toBeUndefined();
  });
});
