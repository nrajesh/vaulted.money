import { describe, expect, it } from "vitest";
import {
  duplicateTransactionPayload,
  transactionCopyToEdit,
} from "./duplicateTransaction";
import type { Transaction } from "@/types/dataProvider";

const base: Transaction = {
  id: "t1",
  user_id: "ledger-1",
  date: "2026-11-01T00:00:00.000Z",
  amount: -42.5,
  currency: "EUR",
  account: "Checking",
  vendor: "Albert Heijn",
  category: "Groceries",
  created_at: "2026-11-01T00:00:00.000Z",
  recurrence_id: "r1",
  recurrence_frequency: "monthly",
  is_projected: true,
};

describe("duplicateTransactionPayload", () => {
  it("drops the id, schedule link and projection flags", () => {
    const copy = duplicateTransactionPayload({ ...base, remarks: "Weekly" });
    expect(copy).not.toHaveProperty("id");
    expect(copy).not.toHaveProperty("created_at");
    expect(copy.recurrence_id).toBeUndefined();
    expect(copy.recurrence_frequency).toBeUndefined();
    expect(copy.is_projected).toBeUndefined();
    expect(copy.amount).toBe(-42.5);
    expect(copy.remarks).toBe("Weekly (Copy)");
  });

  it("does not write 'null (Copy)' when there are no notes", () => {
    expect(duplicateTransactionPayload(base).remarks).toBe("(Copy)");
    expect(
      duplicateTransactionPayload({ ...base, remarks: null }).remarks,
    ).toBe("(Copy)");
  });
});

describe("duplicating a row whose payee is also an account", () => {
  it("stays one row unless it already was half of a transfer", () => {
    expect(duplicateTransactionPayload(base).singleSided).toBe(true);
    expect(
      duplicateTransactionPayload({ ...base, transfer_id: "t1" }).singleSided,
    ).toBe(false);
  });
});

describe("copy opened in the add window", () => {
  const original = {
    id: "1",
    created_at: "x",
    date: "2026-01-05T12:00:00",
    account: "Checking",
    vendor: "",
    amount: -20,
    remarks: "Lunch",
    transfer_id: "t",
    recurrence_id: "r",
  } as unknown as Transaction;

  it("is new, dated today, with the notes as they were", () => {
    const rows = [
      original,
      { ...original, id: "2", account: "Savings", amount: 20 },
    ];
    const copy = transactionCopyToEdit(original, rows, new Date(2026, 10, 8));
    expect(copy).not.toHaveProperty("id");
    expect(copy).toMatchObject({
      date: "2026-11-08T12:00:00",
      remarks: "Lunch",
      vendor: "Savings",
      recurrence_id: undefined,
    });
  });
});
