import { describe, expect, it } from "vitest";
import { buildBillPrompt, fieldsFromAiAnswer } from "./aiBillFields";

describe("AI bill reading", () => {
  it("sends the text, not more than the cap", () => {
    const prompt = buildBillPrompt("Total 12.50\n" + "x".repeat(10000));
    expect(prompt).toContain("Total 12.50");
    expect(prompt.length).toBeLessThan(8000);
  });

  it("turns a good answer into fields", () => {
    const fields = fieldsFromAiAnswer({
      date: "2026-12-07",
      payee: "  Jordan  ",
      amount: 148000,
      currency: "inr",
    });
    expect(fields.date?.value.slice(0, 10)).toBe("2026-12-07");
    expect(fields.amount).toMatchObject({ value: 148000, confidence: "high" });
    expect(fields.payee).toMatchObject({ value: "Jordan", isNew: true });
    expect(fields.currency).toBe("INR");
  });

  it("drops malformed values instead of guessing", () => {
    const fields = fieldsFromAiAnswer({
      date: "2026-02-31",
      payee: 42,
      amount: -0,
      currency: "euro",
    });
    expect(fields).toEqual({});
  });

  it("reads an amount sent as text", () => {
    expect(fieldsFromAiAnswer({ amount: "1,250.50" }).amount?.value).toBe(
      1250.5,
    );
  });
});
