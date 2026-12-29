import { toStoredDate } from "@/lib/utils";
import { currencyDecimals } from "@/utils/amountEntry";
import { parseRobustAmount, parseRobustDate } from "@/utils/importUtils";

/**
 * Reads the date, total and payee from a bill's text (spec 036). Scanning
 * only prefills the transaction dialog: nothing is saved without review, and
 * every field says how sure it is, so the dialog can ask about the unsure
 * ones.
 *
 * The decimal separator is taken from the document itself (how most of its
 * amounts are written), never from the app language: a Dutch bill reads
 * "12,50" on an English phone too. "1,234" with nothing else to go on is
 * flagged as ambiguous instead of guessed silently.
 */

export type Confidence = "high" | "low";

export interface BillField<T> {
  value: T;
  confidence: Confidence;
}

export interface BillFields {
  date?: BillField<string>;
  amount?: BillField<number> & { ambiguous: boolean };
  payee?: BillField<string> & { isNew: boolean };
  decimalSeparator?: "." | ",";
}

export interface ExtractOptions {
  /** The ledger's date order, to settle 03/04/2026. */
  dateOrder?: "DMY" | "MDY" | "YMD";
  /** Existing payees, so "ALBERT  HEIJN 1234" matches a known payee. */
  payees?: string[];
  /** The ledger's currency, for a bill that names none. */
  currency?: string;
}

/** Words that mark the amount to pay, strongest first. Lower case. */
const GRAND_TOTAL = [
  "grand total",
  "amount due",
  "total due",
  "balance due",
  "te betalen",
  "totaal te betalen",
  "total a pagar",
  "importe total",
  "gesamtbetrag",
  "zu zahlen",
  "应付",
  "實付",
  "实付",
  "应收",
  "合计",
  "合計",
  "总计",
  "總計",
];
const TOTAL = [
  "total",
  "totaal",
  "totale",
  "summe",
  "gesamt",
  "betrag",
  "importe",
  "bedrag",
  "金额",
  "金額",
];
/** Weaker still: a confirmation or statement line that names the amount. */
const AMOUNT_WORDS = ["amount", "paid", "betaald", "pagado", "bezahlt", "已付"];
/** Says the figure includes tax, so it is what was paid. */
const INCLUDES_TAX = [
  "incl",
  "inkl",
  "inclusief",
  "ttc",
  "brutto",
  "iva incluido",
  "total gross",
];
/** Lines that look like a total but are not the amount paid. */
const NOT_TOTAL = [
  "subtotal",
  "sub total",
  "subtotaal",
  "excl",
  "netto",
  "total ht",
  "zwischensumme",
  "btw",
  "vat",
  "tax",
  "iva",
  "mwst",
  "ust",
  "tip",
  "fooi",
  "change",
  "wisselgeld",
  "cambio",
  "rückgeld",
  "小计",
  "小計",
  "税",
  "找零",
  // Savings and loyalty lines ("Totaal prijsvoordeel 3,86").
  "voordeel",
  "korting",
  "discount",
  "saving",
  "you saved",
  "punten",
  "points",
];
const SUBTOTAL = ["subtotal", "sub total", "subtotaal", "zwischensumme"];
/** Something taken off the price. */
const REDUCTIONS = [
  "voordeel",
  "korting",
  "discount",
  "saving",
  "descuento",
  "rabatt",
];
/** Money handed over, not spent: "Contant 150,00", "Cash tendered". */
const TENDERED = [
  "contant",
  "cash",
  "tendered",
  "ontvangen",
  "efectivo",
  "bar ",
];

// A number with optional thousands groups and an optional 1-2 digit decimal part.
// A space only groups a full three digits that end there ("1 250,00"), so
// two columns such as "131,12 22,76" stay two numbers.
const AMOUNT =
  /-?\d{1,3}(?:[.,]\d{2,3}|\s\d{3}(?![.,]?\d))*(?:[.,]\d{1,2})?(?!\d)|-?\d+(?:[.,]\d{1,2})?(?!\d)/g;

/** The same for dinar and rial, which write three decimals: "1,234.500". */
const AMOUNT_OF_THREE =
  /-?\d{1,3}(?:[.,]\d{3}|\s\d{3}(?![.,]?\d))*(?:[.,]\d{1,3})?(?!\d)|-?\d+(?:[.,]\d{1,3})?(?!\d)/g;

/** How many decimals the bill's prices have. */
type Decimals = 2 | 3;
/** A decimal part, possibly with a digit lost. */
const PART = { 2: /[.,]\d{1,2}$/, 3: /[.,]\d{1,3}$/ };
/** A whole decimal part. */
const FULL_PART = { 2: /[.,]\d{2}$/, 3: /[.,]\d{3}$/ };

const THREE_DECIMALS = /\b(?:kwd|bhd|omr|jod|tnd|lyd)\b|د\.?ك/i;
/**
 * "KD" is also a product code ("Plank KD 1200"), so it means dinar only beside
 * a figure with three decimals, and only when no other currency is named.
 */
const KD = /\bk\.?d\.?\s*\d[\d.,]*[.,]\d{3}(?!\d)|[.,]\d{3}\s*k\.?d\b/i;
/** Currencies whose prices never have three decimals. */
const OTHER_CURRENCY =
  /[€$£₹¥]|\b(?:eur|usd|gbp|inr|rs|rp|idr|cny|rmb|chf|aud|cad)\b/i;

/** A currency sign or code on the line: the figure there is money. */
const CURRENCY =
  /[€$£₹¥]|\b(?:eur|usd|gbp|inr|rs\.?|cny|rmb|chf|aud|cad|kwd|bhd|omr|jod|tnd|lyd|kd)\b|\(rs\.?\)/i;

/** What the bill says goes first, then the ledger's currency. */
const decimalsOf = (text: string, currency?: string): Decimals =>
  THREE_DECIMALS.test(text) ||
  (!OTHER_CURRENCY.test(text) &&
    (KD.test(text) || currencyDecimals(currency) === 3))
    ? 3
    : 2;

const includesAny = (line: string, words: string[]) =>
  words.some((word) => line.includes(word));

/**
 * The document's decimal separator: the one most amounts end with
 * ("12,50" → ","). Indian grouping (1,23,456.78) still ends in ".".
 */
export const detectDecimalSeparator = (
  text: string,
  decimals: Decimals = 2,
): "." | "," | undefined => {
  let dots = 0;
  let commas = 0;
  for (const match of text.matchAll(
    decimals === 3 ? /\d([.,])\d{3}(?![\d.,])/g : /\d([.,])\d{2}(?![\d.,])/g,
  )) {
    if (match[1] === ".") dots += 1;
    else commas += 1;
  }
  if (dots === commas) return undefined;
  return dots > commas ? "." : ",";
};

const amountsIn = (line: string, decimals: Decimals) =>
  [
    ...line
      // "20  000": a faint mark split one figure in two; no price is "000".
      .replace(/(\d) {1,2}(000)(?!\d)/g, "$1$2")
      .replace(/(\d) (\d{3})(?!\d)/g, "$1$2")
      .matchAll(decimals === 3 ? AMOUNT_OF_THREE : AMOUNT),
  ]
    .map((m) => m[0].trim())
    .filter((token) => !/^\d{4}$/.test(token)); // years, store numbers

/**
 * Amounts with whether a currency sign or code sits right beside each one
 * ("€ 42", "42 EUR", "Rs. 42"), so "Account 123456 paid €42" ties the euro to
 * 42 and not to the account number.
 */
const amountsWithCurrency = (line: string, decimals: Decimals) => {
  const text = line.replace(/(\d) (\d{3})(?!\d)/g, "$1$2");
  return [...text.matchAll(decimals === 3 ? AMOUNT_OF_THREE : AMOUNT)]
    .filter((m) => !/^\d{4}$/.test(m[0].trim()))
    .map((m) => {
      const start = m.index ?? 0;
      const before = text.slice(Math.max(0, start - 6), start);
      const after = text.slice(start + m[0].length, start + m[0].length + 6);
      return {
        token: m[0].trim(),
        withCurrency:
          /(?:[€$£₹¥]|\b(?:eur|usd|gbp|inr|rs\.?|cny|rmb|chf|aud|cad|kwd|bhd|omr|jod|tnd|lyd|kd)|\(rs\.?\))\s*$/i.test(
            before,
          ) ||
          /^\s*(?:[€$£₹¥]|(?:eur|usd|gbp|inr|cny|rmb|chf|aud|cad|kwd|bhd|omr|jod|tnd|lyd|kd)\b)/i.test(
            after,
          ),
      };
    });
};

/** Whole amounts written in groups of three: "38.000", "1,565,938". */
const GROUPED = /^-?\d{1,3}(?:([.,])\d{3})(?:\1\d{3})*$/;

export const readAmount = (
  token: string,
  separator?: "." | ",",
  decimals: Decimals = 2,
) => {
  if (decimals === 3) {
    const digits = (text: string) => text.replace(/\D/g, "");
    const part = /([.,])(\d{1,3})$/.exec(token);
    // Three digits after the bill's other mark are thousands, or the mark was
    // misread: ask.
    const other = part?.[2].length === 3 && part[1] !== separator;
    if (!part || (other && separator)) {
      return { value: Number(digits(token)), ambiguous: Boolean(part) };
    }
    return {
      value: Number(`${digits(token.slice(0, part.index)) || "0"}.${part[2]}`),
      ambiguous: other,
    };
  }
  // Prices have no three decimals, so "38.000" is thirty-eight thousand. The
  // mark may still be a misread one, unless the bill's cents use the other.
  const grouped = GROUPED.exec(token);
  if (grouped) {
    return {
      value: Math.abs(Number(token.replace(/[.,]/g, ""))),
      ambiguous: !separator || grouped[1] === separator,
    };
  }
  // No thousands mark is followed by one or two digits, so "18.70" on a
  // comma-decimal bill is a misread comma, not eighteen hundred and seventy.
  const ending = /([.,])\d{1,2}$/.exec(token)?.[1] as "." | "," | undefined;
  return {
    value: Math.abs(parseRobustAmount(token, ending ?? separator)),
    ambiguous: false,
  };
};

/** "Total incl. VAT": a total that names the tax it already contains. */
const isGrossTotal = (line: string) =>
  includesAny(line, INCLUDES_TAX) && includesAny(line, TOTAL);

const findAmount = (
  lines: string[],
  separator: "." | "," | undefined,
  decimals: Decimals,
) => {
  const amounts = (line: string) => amountsIn(line, decimals);
  const readOne = (token: string) => readAmount(token, separator, decimals);
  // Whole amounts in groups of three, more than once, and no cents anywhere: a
  // currency written without them (rupiah, yen), so nothing is ambiguous.
  const wholeOnly =
    !separator &&
    decimals === 2 &&
    lines.flatMap(amounts).filter((token) => GROUPED.test(token)).length > 1;
  const notZero = (token: string) => /[1-9]/.test(token);
  const pick = (
    words: string[],
    skip = (line: string) => includesAny(line, NOT_TOTAL),
  ) => {
    // The last matching line: totals come after their parts.
    for (let i = lines.length - 1; i >= 0; i--) {
      const lower = lines[i].toLowerCase();
      if (!includesAny(lower, words) || skip(lower)) continue;
      // On a bill that writes cents, a bare "3" or "1" on a total line is a
      // count or a misread figure ("3 Totaal cob 1S"), not the total. A grouped
      // whole amount ("Total 1,234") still counts.
      const money = (found: string[]) =>
        separator || wholeOnly
          ? found.filter(
              (token) =>
                /[.,]\d{1,2}$|\d[.,\s]\d{3}$/.test(token) ||
                // Without cents a price may have lost its mark: "20000".
                (wholeOnly && /^\d{5,8}$/.test(token)),
            )
          : found;
      // "Total items 0" says nothing about the amount to pay.
      let tokens = money(amounts(lines[i])).filter(notZero);
      // "TOTAL" alone on its line, the amount on the next. Only when the
      // line holds nothing but the label: "Totaal prijsvoordeel" with its
      // figure misread must not borrow the next line's VAT base.
      const next = lines[i + 1];
      const labelOnly =
        lower.replace(/[^\p{L}]/gu, "").length <=
        Math.max(
          ...words
            .filter((word) => lower.includes(word))
            .map((word) => word.replace(/\s/g, "").length),
        ) +
          1;
      if (
        tokens.length === 0 &&
        next &&
        labelOnly &&
        // A figure that is there but unreadable is no reason to take the
        // next line's, and the cash handed over never is the total.
        !/\d/.test(lines[i]) &&
        !includesAny(next.toLowerCase(), [...NOT_TOTAL, ...TENDERED])
      ) {
        tokens = money(amounts(next)).filter(notZero);
      }
      if (tokens.length > 0) return tokens[tokens.length - 1];
    }
    return undefined;
  };
  // A gross total names the tax, which would otherwise rule its line out.
  // "Total tax included: 5,272" can also mean the tax alone, so a larger plain
  // total wins: nothing on a bill is more than its gross total.
  const gross = pick(TOTAL, (line) => !isGrossTotal(line));
  const plain = pick(GRAND_TOTAL) ?? pick(TOTAL);
  const valueOf = (token: string) => readOne(token).value;
  const strong =
    gross && plain
      ? valueOf(plain) > valueOf(gross)
        ? plain
        : gross
      : (gross ?? plain ?? pick(AMOUNT_WORDS));
  if (strong) {
    const read = readOne(strong);
    if (wholeOnly) read.ambiguous = false;
    if (read.value > 0) {
      return {
        ...read,
        // "247.8" is a figure with a digit lost, not a price: ask.
        confidence: (read.ambiguous || /[.,]\d$/.test(strong)
          ? "low"
          : "high") as Confidence,
      };
    }
  }
  // Only a subtotal: the nearest thing to a total this bill shows, unless
  // something was taken off it afterwards.
  const reduced = lines.some((line) =>
    includesAny(line.toLowerCase(), REDUCTIONS),
  );
  const subtotal = reduced ? undefined : pick(SUBTOTAL, () => false);
  if (subtotal) {
    return {
      ...readOne(subtotal),
      confidence: "low" as Confidence,
    };
  }
  // No total line. Score what is left: a figure beside a currency sign or
  // code beats a bare number (an account or reference number), and among
  // equals the largest wins (a total is at least each of its parts).
  let best: { value: number; ambiguous: boolean; score: number } | undefined;
  for (const line of lines) {
    // A subtotal, VAT, change or cash-handed-over figure is not the amount.
    const lowerLine = line.toLowerCase();
    if (includesAny(lowerLine, NOT_TOTAL) || includesAny(lowerLine, TENDERED))
      continue;
    // A label such as "Amount (Rs.)" vouches for the line's only figure.
    const labelCurrency = CURRENCY.test(line);
    const found = amountsWithCurrency(line, decimals);
    for (const { token, withCurrency: beside } of found) {
      const withCurrency = beside || (labelCurrency && found.length === 1);
      const hasDecimals =
        PART[decimals].test(token) || (wholeOnly && GROUPED.test(token));
      if (!hasDecimals && !withCurrency) continue;
      if (!hasDecimals && token.replace(/\D/g, "").length > 7) continue;
      const read = readOne(token);
      const score =
        (withCurrency ? 2 : 0) + (FULL_PART[decimals].test(token) ? 1 : 0);
      if (
        !best ||
        score > best.score ||
        (score === best.score && read.value > best.value)
      ) {
        best = { ...read, score };
      }
    }
  }
  return best && best.value > 0
    ? {
        value: best.value,
        ambiguous: best.ambiguous,
        confidence: "low" as Confidence,
      }
    : undefined;
};

const MONTHS: Record<string, number> = {};
[
  ["jan", "january", "januari", "enero", "januar", "ene"],
  ["feb", "february", "februari", "febrero", "februar"],
  ["mar", "march", "maart", "marzo", "märz", "mrt", "maerz"],
  ["apr", "april", "abril", "abr"],
  ["may", "mei", "mayo", "mai"],
  ["jun", "june", "juni", "junio"],
  ["jul", "july", "juli", "julio"],
  ["aug", "august", "augustus", "agosto", "ago"],
  ["sep", "sept", "september", "septiembre", "setiembre"],
  ["oct", "october", "oktober", "octubre", "okt"],
  ["nov", "november", "noviembre"],
  ["dec", "december", "diciembre", "dezember", "dic", "dez"],
].forEach((names, month) => names.forEach((name) => (MONTHS[name] = month)));

const noon = (y: number, m: number, d: number) => {
  const date = new Date(y, m, d, 12);
  return date.getFullYear() === y &&
    date.getMonth() === m &&
    date.getDate() === d
    ? toStoredDate(date.toISOString())
    : undefined;
};

export const findDate = (text: string, order: ExtractOptions["dateOrder"]) => {
  // 2026年3月1日
  const cjk = text.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (cjk) {
    const iso = noon(+cjk[1], +cjk[2] - 1, +cjk[3]);
    if (iso) return { value: iso, confidence: "high" as Confidence };
  }
  // 2026-03-01 or 2026/03/01
  const ymd = text.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (ymd) {
    const iso = noon(+ymd[1], +ymd[2] - 1, +ymd[3]);
    if (iso) return { value: iso, confidence: "high" as Confidence };
  }
  // 1 March 2026, 1 mrt 2026, 7 de marzo de 2026, March 1, 2026
  const named =
    text.match(
      /\b(\d{1,2})\.?\s+(?:de\s+)?([a-zäé]{3,10})\.?,?\s+(?:de\s+)?(\d{4})\b/i,
    ) ?? text.match(/\b([a-zäé]{3,10})\.?\s+(\d{1,2}),?\s+(\d{4})\b/i);
  if (named) {
    const dayFirst = /^\d/.test(named[1]);
    const month = MONTHS[(dayFirst ? named[2] : named[1]).toLowerCase()];
    const day = +(dayFirst ? named[1] : named[2]);
    if (month !== undefined) {
      const iso = noon(+named[3], month, day);
      if (iso) return { value: iso, confidence: "high" as Confidence };
    }
  }
  // 01/03/2026, 01-03-26: the ledger's date order settles 01/03.
  const numeric = text.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})\b/);
  if (numeric) {
    const [, a, b, yearText] = numeric;
    const year = yearText.length === 2 ? 2000 + +yearText : +yearText;
    const unclear = +a <= 12 && +b <= 12 && a !== b;
    const monthFirst =
      +a <= 12 && +b > 12 ? true : +a > 12 ? false : order === "MDY";
    const formatted = `${a}/${b}/${year}`;
    const iso = parseRobustDate(
      formatted,
      monthFirst ? "M/d/yyyy" : "d/M/yyyy",
    );
    if (iso) {
      return {
        value: iso,
        confidence: (unclear ? "low" : "high") as Confidence,
      };
    }
  }
  return undefined;
};

const normalise = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9一-鿿]+/g, " ")
    .trim();

const distance = (a: string, b: string) => {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const saved = row[j];
      row[j] = Math.min(
        row[j] + 1,
        row[j - 1] + 1,
        previous + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      previous = saved;
    }
  }
  return row[b.length];
};

/** An existing payee the line names, allowing for scanning typos. */
export const matchPayee = (line: string, payees: string[]) => {
  const text = normalise(line);
  if (!text) return undefined;
  let best: { name: string; score: number } | undefined;
  for (const name of payees) {
    const key = normalise(name);
    if (key.length < 3) continue;
    const score = text.includes(key)
      ? 0
      : distance(text.slice(0, key.length + 2), key) / key.length;
    if (score <= 0.25 && (!best || score < best.score)) best = { name, score };
  }
  return best?.name;
};

/**
 * A line that could be a name: a word of three letters or more, mostly
 * letters, and not a phone status bar ("15:38 4 wI=" in a screenshot).
 */
const looksLikeName = (line: string) => {
  if (/^\d{1,2}:\d{2}\b/.test(line)) return false;
  if (!/\p{L}{3,}/u.test(line)) return false;
  const chars = line.replace(/\s/g, "");
  const letters = (chars.match(/\p{L}/gu) ?? []).length;
  return letters >= chars.length / 2;
};

const PAYEE_LABEL =
  /^(?:payment\s*\/\s*payee|payee(?: name)?|paid to|beneficiary(?: name)?|creditor'?s name|recipient|begunstigde|ontvanger|beneficiario|empfänger)\b[\s:]*(.*)$/i;

/**
 * The value beside a payee label on a bank receipt, without the account
 * number in front of the name ("50100236960300-Jayanth" is "Jayanth").
 */
const labelledPayee = (lines: string[]) => {
  for (let i = 0; i < lines.length; i++) {
    const match = PAYEE_LABEL.exec(lines[i]);
    if (!match) continue;
    const value = (match[1] || lines[i + 1] || "")
      .replace(/^[\dX*\s]{6,}[-:\s]+/i, "")
      .replace(/\s+/g, " ")
      .trim();
    if (looksLikeName(value)) return value.slice(0, 60);
  }
  return undefined;
};

/** "Bill to" and the like: the lines after it name the customer. */
const CUSTOMER_LABEL =
  /^(?:bill(?:ed)? to|invoice to|ship(?:ped)? to|sold to|customer|factuuradres|factuur aan|klant|rechnung an|facturar a|cliente)\b/i;

/** Endings that mark a company's name. */
const COMPANY =
  /(?:^|[\s,])(?:b\.?v\.?|n\.?v\.?|ltd\.?|llc|inc\.?|gmbh|plc|s\.a\.|s\.l\.|pvt\.?|limited)$/i;

/** The lines without the customer's block (the label and the name under it). */
const withoutCustomer = (lines: string[]) => {
  let skip = 0;
  return lines.filter((line) => {
    if (CUSTOMER_LABEL.test(line)) skip = 2;
    return skip === 0 || (skip--, false);
  });
};

const findPayee = (allLines: string[], payees: string[]) => {
  const lines = withoutCustomer(allLines);
  // A known payee anywhere near the top wins.
  for (const line of lines.slice(0, 8)) {
    const known = matchPayee(line, payees);
    if (known)
      return { value: known, confidence: "high" as Confidence, isNew: false };
  }
  // A receipt that labels the payee: "Payment/Payee 50100236960300-Jayanth".
  const labelled = labelledPayee(lines);
  if (labelled) {
    const known = matchPayee(labelled, payees);
    return known
      ? { value: known, confidence: "high" as Confidence, isNew: false }
      : { value: labelled, confidence: "low" as Confidence, isNew: true };
  }
  // A company name is likelier the sender than whatever comes first.
  const company = lines.find(
    (line) => COMPANY.test(line) && looksLikeName(line),
  );
  if (company) {
    const value = company.replace(/\s+/g, " ").slice(0, 60);
    return { value, confidence: "low" as Confidence, isNew: true };
  }
  // Otherwise the first line that reads like a name.
  const first = lines
    .slice(0, 6)
    .find(
      (line) =>
        looksLikeName(line) &&
        !includesAny(line.toLowerCase(), [
          ...TOTAL,
          ...NOT_TOTAL,
          "original",
          "receipt",
          "invoice",
          "factuur",
          "bon",
          "kassenbon",
          "ticket",
          "recibo",
          "factura",
          "rechnung",
          "发票",
          "收据",
        ]) &&
        !/(www\.|https?:|@|\btel\b|\+\d)/i.test(line),
    );
  if (!first) return undefined;
  // The paper's edge or a crease before the name reads as a thin stroke:
  // "I HARBOUR", "| Kiosk".
  const value = first
    .replace(/^(?:[|Il1!i{}[\]()_~=—-]\s+)+/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  return { value, confidence: "low" as Confidence, isNew: true };
};

const TAX = /\b(?:vat|btw|tax|iva|mwst)\b/i;

/** Checks the total against "subtotal plus tax", where a bill shows both. */
const crossCheck = (
  amount: BillFields["amount"],
  lines: string[],
  separator: "." | "," | undefined,
  decimals: Decimals,
): BillFields["amount"] => {
  const lastAmount = (line: string) => {
    // A rate ("VAT 21%") is not money.
    const found = amountsIn(
      line.replace(/\d+(?:[.,]\d+)?\s*%/g, ""),
      decimals,
    ).filter((token) => FULL_PART[decimals].test(token));
    return found.length
      ? readAmount(found[found.length - 1], separator, decimals).value
      : undefined;
  };
  const subtotals = lines.filter((line) =>
    includesAny(line.toLowerCase(), SUBTOTAL),
  );
  const taxes = lines
    .filter(
      (line) =>
        TAX.test(line) && !includesAny(line.toLowerCase(), [...TOTAL, "incl"]),
    )
    .map(lastAmount)
    .filter((value) => value !== undefined);
  const subtotal =
    subtotals.length === 1 ? lastAmount(subtotals[0]) : undefined;
  if (!amount || subtotal === undefined || taxes.length === 0) return amount;

  // Whole cents, or thousandths of a dinar.
  const unit = 10 ** decimals;
  const cents = (value: number) => Math.round(value * unit);
  // Tills often print the same tax twice ("TAX 3.63", then "8.25% TAX RATE
  // 3.63"), so it is counted once too.
  const sums = [taxes, [...new Set(taxes)]].map((each) =>
    each.reduce((total, tax) => total + cents(tax), cents(subtotal)),
  );
  if (sums.includes(cents(amount.value)))
    return { ...amount, confidence: "high" };
  const printed = sums.find((sum) =>
    lines.some((line) => {
      const value = lastAmount(line);
      return value !== undefined && cents(value) === sum;
    }),
  );
  if (printed !== undefined)
    return { ...amount, value: printed / unit, confidence: "high" };
  // Otherwise leave it: many receipts have the tax inside the subtotal.
  return amount;
};

export const extractBillFields = (
  text: string,
  options: ExtractOptions = {},
): BillFields => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const decimals = decimalsOf(text, options.currency);
  const decimalSeparator = detectDecimalSeparator(text, decimals);
  return {
    decimalSeparator,
    amount: crossCheck(
      findAmount(lines, decimalSeparator, decimals),
      lines,
      decimalSeparator,
      decimals,
    ),
    date: findDate(text, options.dateOrder),
    payee: findPayee(lines, options.payees ?? []),
  };
};
