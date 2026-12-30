import { beforeEach, describe, expect, it } from "vitest";
import {
  draftFromPayment,
  rememberCardAccount,
  accountForCard,
  keepSeparate,
  mergeRepeats,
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

  describe("the same payment noted twice", () => {
    const at = (minute: number, over: Partial<WaitingPayment> = {}) => ({
      ...payment,
      id: `n${minute}`,
      date: new Date(2026, 2, 4, 18, minute).toISOString(),
      ...over,
    });

    it("shows one, and remembers the other", () => {
      const merged = mergeRepeats([at(0), at(3)]);
      expect(merged).toHaveLength(1);
      expect(merged[0]).toMatchObject({ id: "n0", repeats: ["n3"] });
    });

    it("shows each once the person says they paid twice, also after a restart", () => {
      const merged = mergeRepeats([at(0), at(4)]);
      keepSeparate([merged[0].id, ...(merged[0].repeats ?? [])]);
      const apart = mergeRepeats([at(0), at(4)]);
      expect(apart.map((p) => p.id)).toEqual(["n0", "n4"]);
      expect(apart.every((p) => !p.repeats)).toBe(true);
      // Another payment noted twice is still shown once.
      expect(mergeRepeats([at(40), at(41)])).toHaveLength(1);
      localStorage.clear();
    });

    it("keeps payments that differ, are later, or were noted by hand", () => {
      expect(mergeRepeats([at(0), at(3, { amount: "13" })])).toHaveLength(2);
      expect(mergeRepeats([at(0), at(3, { card: "Amex" })])).toHaveLength(2);
      expect(mergeRepeats([at(0), at(30)])).toHaveLength(2);
      expect(
        mergeRepeats([at(0, { card: "" }), at(3, { card: "" })]),
      ).toHaveLength(2);
    });

    it("writes a doubled payee once", () => {
      const payee = (name: string) =>
        mergeRepeats([at(0, { payee: name })])[0].payee;
      expect(payee("Cinema 12 BarCinema 12 Bar")).toBe("Cinema 12 Bar");
      expect(payee("TinTin")).toBe("TinTin");
      expect(payee("Corner Bakery")).toBe("Corner Bakery");
    });
  });
});
