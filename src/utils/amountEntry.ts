/**
 * What an amount box understands: a plain amount in any region's writing
 * ("1,234.50", "1.234,50"), a small sum ("12.50+8.20") and, when the setting
 * "Fill in the decimals for me" is on, digits that fall into place from the
 * right (1234 is 12.34).
 */

/** The mark this device writes before the decimals. */
export const decimalMark = (): "." | "," =>
  new Intl.NumberFormat(undefined)
    .formatToParts(1.5)
    .find((part) => part.type === "decimal")?.value === ","
    ? ","
    : ".";

const known = new Map<string, number>();

/** How many decimals a currency has: 2 for euro, 0 for yen, 3 for dinar. */
export function currencyDecimals(code?: string | null): number {
  if (!code) return 2;
  const saved = known.get(code);
  if (saved !== undefined) return saved;
  let decimals = 2;
  try {
    decimals =
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: code,
      }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    // A currency the person made up themselves.
  }
  known.set(code, decimals);
  return decimals;
}

export interface EntryRules {
  mark: "." | ",";
  /** Decimals an amount can hold; anything finer is rounded. */
  decimals: number;
  /** "Fill in the decimals for me" is on. */
  fill: boolean;
  /** Only for balances and limits; other amounts take their sign elsewhere. */
  negative?: boolean;
}

const OPERATOR = /[+\-×÷]/;
const isFactor = (operator?: string) => operator === "×" || operator === "÷";

export const roundTo = (value: number, decimals: number) => {
  const rounded = Number(
    `${Math.round(Number(`${Math.abs(value)}e${decimals}`))}e-${decimals}`,
  );
  // Written with an exponent: a trace left by adding decimals, or huge.
  if (Number.isNaN(rounded)) return Math.abs(value) < 1 ? 0 : value;
  return value < 0 && rounded !== 0 ? -rounded : rounded;
};

/** 1,234,567 or 12,34,567: one kind of mark, and three digits at the end. */
const GROUPED = /^\d{1,3}([.,])(?:\d{2,3}\1)*\d{3}$/;

/**
 * One written amount, without a sign. Null when there is no digit in it, or
 * when its marks make no amount: 12.50.5 must not be read as 12505.
 */
export function readAmount(
  text: string,
  { mark, decimals }: Pick<EntryRules, "mark" | "decimals">,
): number | null {
  if (!/\d/.test(text)) return null;
  const marks = text.match(/[.,]/g) ?? [];
  const last = marks.at(-1);
  let decimalAt = text.search(/[.,][^.,]*$/);
  if (marks.length > 1 && marks.every((each) => each === last)) {
    // 1.234.567: the same mark twice can only group thousands.
    decimalAt = -1;
  } else if (marks.length === 1 && /^[1-9]\d{0,2}[.,]\d{3}$/.test(text)) {
    // "1,234" is a thousand and some, unless the currency has three decimals
    // and this is the device's own decimal mark. A dot stays a decimal point
    // where the device uses one.
    const decimal =
      decimals === 0
        ? false
        : decimals >= 3
          ? last === mark
          : last === "." && mark === ".";
    if (!decimal) decimalAt = -1;
  }
  const whole = decimalAt < 0 ? text : text.slice(0, decimalAt);
  const part = decimalAt < 0 ? "" : text.slice(decimalAt + 1);
  if (/[.,]/.test(whole) && !GROUPED.test(whole)) return null;
  return Number(`${whole.replace(/\D/g, "") || "0"}.${part || "0"}`);
}

const isUnreadable = (
  text: string,
  rules: Pick<EntryRules, "mark" | "decimals">,
) => /\d/.test(text) && readAmount(text, rules) === null;

/** The box's text split at its operators; `sign` is a leading minus. */
function split(text: string) {
  const sign = text.startsWith("-") ? "-" : "";
  const body = sign ? text.slice(1) : text;
  return {
    sign,
    parts: body.split(OPERATOR),
    operators: body.match(new RegExp(OPERATOR, "g")) ?? [],
  };
}

const group = (digits: string, mark: string) =>
  digits.replace(/\B(?=(\d{3})+$)/g, mark === "," ? "." : ",");

/** 1234 with two decimals is "12.34". */
function fillIn(text: string, decimals: number, mark: string) {
  const digits = text.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (!digits) return "";
  if (decimals === 0) return group(digits, mark);
  const padded = digits.padStart(decimals + 1, "0");
  return `${group(padded.slice(0, -decimals), mark)}${mark}${padded.slice(-decimals)}`;
}

/** An amount as the box shows it when nobody is typing in it. */
export function writeAmount(value: number, rules: EntryRules): string {
  const { mark, decimals, fill } = rules;
  const size = roundTo(Math.abs(value), decimals);
  const shown =
    !fill && Number.isInteger(size) ? String(size) : size.toFixed(decimals);
  const [whole, part] = shown.split(".");
  const sign = value < 0 && size !== 0 ? "-" : "";
  return `${sign}${fill ? group(whole, mark) : whole}${part ? mark + part : ""}`;
}

/**
 * Tidies what was typed or pasted: drops letters, symbols and spaces, writes
 * every operator one way and keeps the last of two operators in a row.
 */
export function tidy(raw: string, { negative }: Pick<EntryRules, "negative">) {
  const text = raw
    .replace(/[*xX×]/g, "×")
    .replace(/[/:÷]/g, "÷")
    .replace(/[-\u2212\u2013]/g, "-")
    .replace(/[^\d.,+\-×÷]/g, "")
    .replace(/[+\-×÷]+(?=[+\-×÷])/g, "");
  return negative ? text.replace(/^[+×÷]/, "") : text.replace(/^[+\-×÷]/, "");
}

/** The text after a key was pressed, with the decimals filled in if asked. */
export function typeAmount(raw: string, rules: EntryRules): string {
  const text = tidy(raw, rules);
  const { fill, mark, decimals } = rules;
  if (!fill) return text;
  const { sign, parts, operators } = split(text);
  return (
    sign +
    parts
      .map((part, index) => {
        const operator = operators[index - 1] ?? "";
        // After × or ÷ comes a count, such as 3 people: typed as it is.
        return (
          operator + (isFactor(operator) ? part : fillIn(part, decimals, mark))
        );
      })
      .join("")
  );
}

/** Pasted text keeps its value: "1,234.50" and 12 are not filled in. */
export function pasteAmount(raw: string, rules: EntryRules): string {
  const { sign, parts, operators } = split(tidy(raw, rules));
  if (parts.some((part) => isUnreadable(part, rules))) return "";
  return (
    sign +
    parts
      .map((part, index) => {
        const operator = operators[index - 1] ?? "";
        const value = readAmount(part, rules);
        return (
          operator +
          (value === null
            ? ""
            : isFactor(operator)
              ? String(value).replace(".", rules.mark)
              : writeAmount(value, rules))
        );
      })
      .join("")
  );
}

export interface Outcome {
  /** Null when there is no amount yet, or none is possible. */
  value: number | null;
  /** True once a second number follows an operator. */
  isSum: boolean;
  dividedByZero: boolean;
  /** A number in it has marks that make no amount, such as 12.50.5. */
  unreadable: boolean;
}

/** Works out the box's text. × and ÷ go before + and -. */
export function workOut(text: string, rules: EntryRules): Outcome {
  const { sign, parts, operators } = split(text);
  const numbers = parts.map((part, index) => {
    if (!rules.fill || isFactor(operators[index - 1]))
      return readAmount(part, rules);
    // fillIn wrote this one, so where the decimals start is known.
    const digits = part.replace(/\D/g, "");
    return digits ? Number(`${digits}e-${rules.decimals}`) : null;
  });
  const unreadable = parts.some(
    (part, index) => /\d/.test(part) && numbers[index] === null,
  );
  // An operator still waiting for its number is left out.
  while (numbers.length > 1 && numbers.at(-1) === null) numbers.pop();
  if (unreadable || numbers[0] === null)
    return { value: null, isSum: false, dividedByZero: false, unreadable };

  let sum = 0;
  let term = sign ? -numbers[0] : numbers[0];
  let dividedByZero = false;
  for (let index = 1; index < numbers.length; index++) {
    const operator = operators[index - 1];
    const number = numbers[index] ?? 0;
    if (operator === "×") term *= number;
    else if (operator === "÷") {
      if (number === 0) dividedByZero = true;
      else term /= number;
    } else {
      sum += term;
      term = operator === "-" ? -number : number;
    }
  }
  return {
    value: dividedByZero ? null : roundTo(sum + term, rules.decimals),
    isSum: numbers.length > 1,
    dividedByZero,
    unreadable,
  };
}
