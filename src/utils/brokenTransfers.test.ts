import { describe, expect, it } from "vitest";
import type { Transaction } from "@/types/dataProvider";
import { findBrokenTransfers, repairedLegs } from "./brokenTransfers";

const leg = (id: string, account: string, amount: number, currency = "EUR") =>
  ({
    id,
    account,
    amount,
    currency,
    transfer_id: "t",
    date: "2026-12-01",
    created_at: id,
  }) as Transaction;

const accounts = [
  { name: "Euro", currency: "EUR" },
  { name: "Dollar", currency: "USD" },
];

describe("findBrokenTransfers", () => {
  it("leaves a sound transfer alone", () => {
    expect(
      findBrokenTransfers(
        [leg("1", "Euro", -100), leg("2", "Dollar", 108, "USD")],
        accounts,
      ),
    ).toEqual([]);
  });

  it("lists two sides going the same way", () => {
    const [found] = findBrokenTransfers(
      [leg("1", "Euro", -100), leg("2", "Euro", -100)],
      accounts,
    );

    expect([found.leaving.id, found.arriving.id]).toEqual(["1", "2"]);
    expect(repairedLegs(found, 100, accounts).map((t) => t.amount)).toEqual([
      -100, 100,
    ]);
  });

  it("lists a side saved in the wrong currency and corrects it", () => {
    const [found] = findBrokenTransfers(
      [leg("1", "Euro", -100), leg("2", "Dollar", 100)],
      accounts,
    );

    expect(repairedLegs(found, 108, accounts)[1]).toMatchObject({
      amount: 108,
      currency: "USD",
    });
  });
});
