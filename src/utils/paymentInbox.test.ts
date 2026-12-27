import { beforeEach, describe, expect, it } from "vitest";
import {
  draftFromPayment,
  rememberCardAccount,
  accountForCard,
  type WaitingPayment,
} from "./paymentInbox";

const payment: WaitingPayment = {
  id: "1",
  amount: "€ 12,50",
  payee: "corner bakery",
  card: "Visa 1234",
  // Built from local parts, so the expected day holds in any time zone.
  date: new Date(2026, 2, 4, 18, 30).toISOString(),
};
const accounts = [{ name: "Everyday" }, { name: "Visa 1234" }];

describe("payment inbox", () => {
  beforeEach(() => localStorage.clear());

  it("uses the account the card was saved to last time", () => {
    rememberCardAccount("ledger-a", "Visa 1234", "Everyday");
    expect(accountForCard("ledger-a", "visa 1234", accounts)).toBe("Everyday");
  });

  it("falls back to an account named like the card, per ledger", () => {
    rememberCardAccount("ledger-a", "Visa 1234", "Everyday");
    expect(accountForCard("ledger-b", "Visa 1234", accounts)).toBe("Visa 1234");
  });

  it("never offers an account that is gone", () => {
    rememberCardAccount("ledger-a", "Amex", "Closed");
    expect(accountForCard("ledger-a", "Amex", accounts)).toBe("");
  });

  it("fills the form as money spent, with the payee's last category", () => {
    const draft = draftFromPayment(payment, "Everyday", [
      {
        vendor: "Corner Bakery",
        category: "Food",
        sub_category: "Bread",
        date: "2026-01-01",
      },
      {
        vendor: "Corner Bakery",
        category: "Treats",
        date: "2026-02-01",
      },
    ]);
    expect(draft).toMatchObject({
      amount: -12.5,
      vendor: "Corner Bakery",
      category: "Treats",
      account: "Everyday",
      date: "2026-03-04T12:00:00",
    });
  });

  it("fills the form as money received when it was noted as income", () => {
    const draft = draftFromPayment({ ...payment, income: true }, "", []);
    expect(draft.amount).toBe(12.5);
  });
});
