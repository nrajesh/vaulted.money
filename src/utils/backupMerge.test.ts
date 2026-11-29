import { describe, expect, it } from "vitest";
import { prepareBackupForAdding, uniqueLedgerName } from "./backupMerge";

const ids = () => {
  let n = 0;
  return () => `new-${++n}`;
};

describe("uniqueLedgerName", () => {
  it("keeps a free name and counts up a taken one", () => {
    expect(uniqueLedgerName("Family", [])).toBe("Family");
    expect(uniqueLedgerName("Family", [" family "])).toBe("Family (01)");
    expect(uniqueLedgerName("Family", ["Family", "Family (01)"])).toBe(
      "Family (02)",
    );
    expect(uniqueLedgerName("Family (01)", ["Family (01)"])).toBe(
      "Family (02)",
    );
  });
});

describe("prepareBackupForAdding", () => {
  const data = {
    ledgers: [{ id: "L", name: "Family", currency: "EUR" }],
    transactions: [
      {
        id: "t1",
        ledger_id: "L",
        transfer_id: "x",
        recurrence_id: "s1",
      },
      { id: "t2", ledger_id: "L", transfer_id: "x" },
      { id: "orphan", ledger_id: "gone" },
    ],
    scheduled_transactions: [{ id: "s1", ledger_id: "L" }],
    accounts: [{ id: "a1", ledger_id: "L", currency: "USD" }],
    vendors: [{ id: "v1", ledger_id: "L", account_id: "a1" }],
    categories: [{ id: "c1", ledger_id: "L" }],
    sub_categories: [{ id: "sc1", ledger_id: "L", category_id: "c1" }],
    budgets: [
      { id: "b1", ledger_id: "L", category_id: "c1", sub_category_id: "sc1" },
    ],
  };

  it("gives every record and reference a new id, consistently", () => {
    const rows = prepareBackupForAdding(data, ["Family"], ids());
    const [ledger] = rows.ledgers;
    const [t1, t2] = rows.transactions;

    expect(ledger.name).toBe("Family (01)");
    expect(ledger.id).not.toBe("L");
    expect(rows.transactions).toHaveLength(2);
    expect(t1.user_id).toBe(ledger.id);
    expect(t1).not.toHaveProperty("ledger_id");
    expect(t1.id).not.toBe("t1");
    expect(t1.transfer_id).toBe(t2.transfer_id);
    expect(t1.transfer_id).not.toBe("x");
    expect(t1.recurrence_id).toBe(rows.scheduled_transactions[0].id);
    expect(rows.vendors[0].account_id).toBe(rows.accounts[0].id);
    expect(rows.sub_categories[0].category_id).toBe(rows.categories[0].id);
    expect(rows.budgets[0].category_id).toBe(rows.categories[0].id);
    expect(rows.budgets[0].sub_category_id).toBe(rows.sub_categories[0].id);
  });

  it("keeps the split- prefix transfer detection relies on", () => {
    const rows = prepareBackupForAdding(
      { transactions: [{ id: "t", ledger_id: "L", transfer_id: "split-1" }] },
      [],
      ids(),
    );
    expect(rows.transactions[0].transfer_id).toMatch(/^split-/);
  });

  it("names a single-ledger file's ledger and takes an account's currency", () => {
    const rows = prepareBackupForAdding(
      {
        transactions: [{ id: "t", ledger_id: "L" }],
        accounts: [{ id: "a", ledger_id: "L", currency: "USD" }],
      },
      ["Imported ledger"],
      ids(),
    );
    expect(rows.ledgers).toHaveLength(1);
    expect(rows.ledgers[0]).toMatchObject({
      name: "Imported ledger (01)",
      currency: "USD",
    });
    expect(rows.transactions[0].user_id).toBe(rows.ledgers[0].id);
  });

  it("rejects data that is not a backup", () => {
    expect(() => prepareBackupForAdding({ hello: 1 }, [], ids())).toThrow(
      "Invalid data format",
    );
    expect(() => prepareBackupForAdding(null, [], ids())).toThrow(
      "Invalid data format",
    );
  });
});
