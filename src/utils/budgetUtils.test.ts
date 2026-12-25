import { describe, expect, it } from "vitest";
import type {
  Account,
  Budget,
  Transaction,
  Vendor,
} from "@/types/dataProvider";
import { calculateBudgetSpent } from "./budgetUtils";

const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), 2, 12).toISOString();

const tx = (account: string, amount: number): Transaction =>
  ({
    id: `${account}-${amount}`,
    user_id: "l",
    date: today,
    amount,
    currency: "EUR",
    account,
    vendor: "Netflix",
    category: "Entertainment",
    created_at: today,
  }) as Transaction;

const budget = {
  id: "b",
  user_id: "l",
  category_id: "c",
  category_name: "Entertainment",
  target_amount: 90,
  spent_amount: 0,
  currency: "EUR",
  start_date: today,
  end_date: null,
  frequency: "Monthly",
  account_scope: "GROUP",
  account_scope_values: ["Credit Card"],
} as Budget;

const transactions = [tx("Visa", -14), tx("Checking", -50)];
const identity = (amount: number) => amount;

describe("calculateBudgetSpent with an account-type scope", () => {
  it("resolves types from plain account rows linked through the vendor", () => {
    const accounts = [
      { id: "acc-1", type: "Credit Card" },
      { id: "acc-2", type: "Checking" },
    ] as Account[];
    const vendors = [
      { id: "v1", name: "Visa", is_account: true, account_id: "acc-1" },
      { id: "v2", name: "Checking", is_account: true, account_id: "acc-2" },
    ] as Vendor[];
    expect(
      calculateBudgetSpent(
        budget,
        transactions,
        accounts,
        vendors,
        identity,
        "EUR",
      ),
    ).toBe(14);
  });

  it("resolves types from the payees the UI passes, whose id is the vendor id", () => {
    // Same shape as TransactionsContext.accounts: vendor fields plus account details.
    const payees = [
      {
        id: "v1",
        name: "Visa",
        is_account: true,
        account_id: "acc-1",
        type: "Credit Card",
      },
      {
        id: "v2",
        name: "Checking",
        is_account: true,
        account_id: "acc-2",
        type: "Checking",
      },
    ] as unknown as Account[];
    const vendors = payees as unknown as Vendor[];
    expect(
      calculateBudgetSpent(
        budget,
        transactions,
        payees,
        vendors,
        identity,
        "EUR",
      ),
    ).toBe(14);
  });
});

describe("calculateBudgetSpent and transfers", () => {
  const transferLeg = (amount: number): Transaction =>
    ({
      ...tx("Checking", amount),
      id: `leg-${amount}`,
      category: "transfer",
      vendor: "Transfer to Savings",
    }) as Transaction;

  const accountBudget = {
    ...budget,
    account_scope: "ALL",
    account_scope_values: [],
    budget_scope: "account",
    budget_scope_name: "Checking",
  } as Budget;

  const none = [] as Vendor[];

  it("leaves transfers out of an account budget", () => {
    const spent = calculateBudgetSpent(
      accountBudget,
      [tx("Checking", -50), transferLeg(-400)],
      [],
      none,
      identity,
      "EUR",
    );
    expect(spent).toBe(50);
  });

  it("still counts what is moved into a savings goal", () => {
    const goal = { ...accountBudget, is_goal: true } as Budget;
    const spent = calculateBudgetSpent(
      goal,
      [transferLeg(400)],
      [],
      none,
      identity,
      "EUR",
    );
    expect(spent).toBe(-400);
  });

  it("lets a budget on the Transfer category track transfers", () => {
    const transferBudget = {
      ...budget,
      account_scope: "ALL",
      account_scope_values: [],
      category_name: "Transfer",
    } as Budget;
    const spent = calculateBudgetSpent(
      transferBudget,
      [transferLeg(-400)],
      [],
      none,
      identity,
      "EUR",
    );
    expect(spent).toBe(400);
  });
});

describe("calculateBudgetSpent and plain dates", () => {
  it("counts an entry dated the 1st in that month, in every time zone", () => {
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const firstOfMonth = { ...tx("Visa", -40), date: `${month}-01` };

    expect(
      calculateBudgetSpent(
        {
          ...budget,
          start_date: `${month}-01`,
          account_scope: "ALL",
          account_scope_values: [],
        } as Budget,
        [firstOfMonth],
        [],
        [],
        identity,
        "EUR",
      ),
    ).toBe(40);
  });
});

describe("calculateBudgetSpent on the last day of a period", () => {
  it.each(["Quarterly", "Yearly"])("counts 31 December (%s)", (frequency) => {
    const lastDay = {
      ...tx("Visa", -40),
      date: new Date(2026, 11, 31, 12).toISOString(),
    };

    expect(
      calculateBudgetSpent(
        {
          ...budget,
          frequency,
          account_scope: "ALL",
          account_scope_values: [],
        } as Budget,
        [lastDay],
        [],
        [],
        identity,
        "EUR",
        new Date(2026, 11, 31, 18),
      ),
    ).toBe(40);
  });
});
