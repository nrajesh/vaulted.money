import { describe, expect, it } from "vitest";
import type { ScheduledTransaction } from "@/types/dataProvider";
import { applyOccurrenceEditToSchedule } from "./scheduleUtils";

const loanSchedule: ScheduledTransaction = {
  id: "s1",
  user_id: "home",
  account: "Auto Loan",
  vendor: "Kia Finance",
  category: "Transport",
  sub_category: null,
  amount: -450,
  currency: "EUR",
  date: "2027-01-01T12:00:00.000Z",
  frequency: "1m",
  end_date: null,
  remarks: null,
  created_at: "2026-01-01T12:00:00.000Z",
};

describe("applyOccurrenceEditToSchedule", () => {
  it("keeps an expense schedule negative when the amount is edited", () => {
    const updated = applyOccurrenceEditToSchedule(loanSchedule, {
      account: "Auto Loan",
      vendor: "Kia Finance",
      category: "Transport",
      amount: -475,
      recurrenceFrequency: "1m",
    });
    expect(updated.amount).toBe(-475);
  });

  it("keeps an income schedule positive", () => {
    const updated = applyOccurrenceEditToSchedule(
      { ...loanSchedule, amount: 2000 },
      { account: "Auto Loan", vendor: "Employer", amount: 2100 },
    );
    expect(updated.amount).toBe(2100);
  });

  it("keeps the schedule's own identity and next date", () => {
    const updated = applyOccurrenceEditToSchedule(loanSchedule, {
      account: "Auto Loan",
      vendor: "Kia Finance",
      amount: -475,
    });
    expect(updated.id).toBe("s1");
    expect(updated.date).toBe(loanSchedule.date);
    expect(updated.user_id).toBe("home");
  });
});
