import { roundAmount, toStoredDate } from "@/lib/utils";
import type { AIProvider } from "@/types/dataProvider";
import { askAiProvider, parseAiJson } from "@/hooks/useAutoCategorize";
import { roundTo } from "@/utils/amountEntry";
import type { BillFields } from "./extractBillFields";

/**
 * Optional second opinion on a bill (spec 036): the bill's TEXT (never the
 * file) goes to the person's own AI provider, which answers with the date,
 * payee and amount. Only ever run on request, after the AI consent prompt,
 * and its answer only fills the review row: the person still checks it.
 */

/** Bills are short; anything past this is small print. */
const MAX_TEXT = 6000;

export const buildBillPrompt = (text: string) =>
  `
You read the text of one bill, receipt, invoice or payment confirmation and report the payment it records.

Rules:
- "amount": the total actually paid or to pay, as a positive number with a dot for decimals (no thousands separators, no currency sign). Not a subtotal, tax, account number or reference.
- "date": the date of the payment or bill, as YYYY-MM-DD.
- "payee": who was paid (the shop, company or person), short, without account numbers.
- "currency": the ISO 4217 code if the text shows one, otherwise null.
- Use null for anything the text does not show. Do not guess.
Return ONLY a JSON object, no markdown: {"date": string|null, "payee": string|null, "amount": number|null, "currency": string|null}

Bill text:
"""
${text.slice(0, MAX_TEXT)}
"""
`.trim();

interface AiAnswer {
  date?: unknown;
  payee?: unknown;
  amount?: unknown;
  currency?: unknown;
}

const isoNoon = (value: unknown) => {
  if (typeof value !== "string") return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return undefined;
  const [y, m, d] = [+match[1], +match[2] - 1, +match[3]];
  const date = new Date(y, m, d, 12);
  return date.getFullYear() === y &&
    date.getMonth() === m &&
    date.getDate() === d
    ? toStoredDate(date.toISOString())
    : undefined;
};

/** Turns a model's answer into fields, dropping anything malformed. */
export const fieldsFromAiAnswer = (
  answer: AiAnswer,
): BillFields & { currency?: string } => {
  const fields: BillFields & { currency?: string } = {};
  const date = isoNoon(answer.date);
  if (date) fields.date = { value: date, confidence: "high" };
  if (
    typeof answer.currency === "string" &&
    /^[A-Z]{3}$/.test(answer.currency.trim().toUpperCase())
  ) {
    fields.currency = answer.currency.trim().toUpperCase();
  }
  const amount =
    typeof answer.amount === "number"
      ? answer.amount
      : typeof answer.amount === "string"
        ? Number(answer.amount.replace(/[^\d.]/g, ""))
        : NaN;
  if (Number.isFinite(amount) && amount > 0) {
    fields.amount = {
      // Without a currency, keep the most any has.
      value: fields.currency
        ? roundAmount(amount, fields.currency)
        : roundTo(amount, 3),
      confidence: "high",
      ambiguous: false,
    };
  }
  if (typeof answer.payee === "string" && answer.payee.trim()) {
    fields.payee = {
      value: answer.payee.replace(/\s+/g, " ").trim().slice(0, 60),
      confidence: "low",
      isNew: true,
    };
  }
  return fields;
};

/** Asks the provider. Callers must have the person's consent first. */
export const readBillWithAi = async (
  provider: AIProvider,
  apiKey: string,
  text: string,
) => {
  if (!text.trim()) throw new Error("The bill has no readable text.");
  const answer = await askAiProvider(provider, apiKey, buildBillPrompt(text));
  return fieldsFromAiAnswer(parseAiJson<AiAnswer>(answer));
};
