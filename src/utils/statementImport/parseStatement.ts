import { parseRobustAmount } from "@/utils/importUtils";
import { findDate } from "@/utils/billScan/extractBillFields";
import type { PlacedText } from "@/utils/billScan/readBillText";

/**
 * Reads the transactions of a bank statement PDF (one row per transaction)
 * from the text pdf.js finds on each page, with where each piece sits. Banks
 * lay statements out in many ways, so nothing here depends on one bank:
 *
 * - A transaction row is a line that starts with a date and has at least
 *   one money figure (two decimals) to the right of it.
 * - With two figures or more, the last is the running balance and the one
 *   before it the amount. The change in balance from one row to the next
 *   settles whether money went out or came in, whichever column it was in.
 * - Without a balance, a sign ("-", "Dr", "Cr", brackets) or the column it
 *   sits under (Withdrawal/Debit or Deposit/Credit) decides; failing that the
 *   row is money out and marked for a check.
 * - Description lines often wrap above and below the dated line, so every
 *   other line on the page joins the nearest transaction row.
 */

export interface StatementRow {
  /** Position in the statement; stable key for the review rows. */
  index: number;
  /** ISO date at noon. */
  date: string;
  /** 01/02 could be either day or month. */
  dateUnclear: boolean;
  /** A short name for the payee, read from the description. */
  payee: string;
  /** The bank's whole description, for the remarks. */
  description: string;
  /** Negative for money out, positive for money in. */
  amount: number;
  /** Whether in or out was settled by the balance, a sign or a column. */
  signSure: boolean;
  /**
   * What settled in or out. "balance" assumes the balance is money held; on
   * a credit card statement the balance is money owed, so the screen flips
   * those rows for a card account.
   */
  signFrom?: "balance" | "marker" | "column";
  balance?: number;
}

export interface StatementOptions {
  dateOrder?: "DMY" | "MDY";
}

interface Line {
  y: number;
  height: number;
  cells: PlacedText[];
}

/** Rows of a page, top to bottom, keeping each piece's position. */
const linesOf = (items: PlacedText[]): Line[] => {
  const pieces = items
    .filter((item) => item.text.trim())
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: Line[] = [];
  for (const piece of pieces) {
    const line = lines[lines.length - 1];
    const tolerance = Math.max(2, (piece.height || 10) / 2);
    if (line && Math.abs(line.y - piece.y) <= tolerance) {
      line.cells.push(piece);
      line.height = Math.max(line.height, piece.height || 0);
    } else {
      lines.push({ y: piece.y, height: piece.height || 0, cells: [piece] });
    }
  }
  for (const line of lines) line.cells.sort((a, b) => a.x - b.x);
  return lines;
};

const CURRENCY_MARK = /[€$£₹¥]|\b(?:eur|usd|gbp|inr|rs\.?)\b/gi;

/**
 * A money figure in a cell: always two decimals ("1,234.56", "1.234,56",
 * "-42.00", "42.00 Dr", "(42.00)"). Whole numbers in a statement are
 * reference, cheque or serial numbers.
 */
const readMoney = (
  raw: string,
): { value: number; sign?: 1 | -1 } | undefined => {
  let text = raw.replace(CURRENCY_MARK, "").trim();
  let sign: 1 | -1 | undefined;
  const marker = text.match(/\s*\b(cr|dr)\.?$/i);
  if (marker) {
    sign = marker[1].toLowerCase() === "cr" ? 1 : -1;
    text = text.slice(0, marker.index).trim();
  }
  if (/^\(.*\)$/.test(text)) {
    sign = -1;
    text = text.slice(1, -1).trim();
  }
  if (/^-|-$/.test(text)) sign = -1;
  else if (/^\+|\+$/.test(text)) sign = 1;
  text = text.replace(/^[-+]\s*|\s*[-+]$/g, "");
  if (!/^\d{1,3}(?:[.,\s'’]\d{2,3})*[.,]\d{2}$|^\d+[.,]\d{2}$/.test(text)) {
    return undefined;
  }
  const separator = text.charAt(text.length - 3) as "." | ",";
  const value = Math.abs(parseRobustAmount(text, separator));
  return Number.isFinite(value) ? { value, sign } : undefined;
};

/** A cell that is only a date ("12.09.2026", "2026-09-12", "12 Sep 2026"). */
const dateCell = (text: string, order: StatementOptions["dateOrder"]) => {
  const trimmed = text.trim();
  if (trimmed.length > 20 || !/\d/.test(trimmed)) return undefined;
  return findDate(trimmed, order);
};

const DEBIT_WORDS =
  /\b(withdrawals?|debits?|paid out|money out|af|uit|cargos?|retiros?|débito|debe|支出)\b/i;
const CREDIT_WORDS =
  /\b(deposits?|credits?|paid in|money in|bij|abonos?|ingresos?|crédito|haber|收入)\b/i;
const HEADER_WORDS =
  /\b(date|datum|fecha|balance|saldo|amount|bedrag|importe|description|omschrijving|remarks|narration|particulars|details)\b/i;

/** Words of a column heading; two of them on a line without money is a heading. */
const HEADING_WORDS =
  /\b(date|datum|fecha|balance|saldo|amount|bedrag|importe|description|omschrijving|remarks|narration|particulars|details|cheque|chq|ref(erence)?|s\.? ?no|sr\.? ?no|value|withdrawals?|deposits?|debits?|credits?|transaction)\b|\((inr|usd|eur|gbp)\)/gi;

/** A column heading line: heading words and no money figures. */
const isHeader = (text: string) =>
  !/\d[.,]\d{2}\b/.test(text) &&
  ((text.match(HEADING_WORDS) ?? []).length >= 2 ||
    (HEADER_WORDS.test(text) &&
      (DEBIT_WORDS.test(text) || /balance|saldo/i.test(text))) ||
    (DEBIT_WORDS.test(text) && CREDIT_WORDS.test(text)));

const OPENING_OR_CLOSING =
  /opening balance|closing balance|balance (brought|carried) forward|brought forward|carried forward|\bb\/f\b|\bc\/f\b|beginning balance|ending balance|beginsaldo|eindsaldo|saldo (inicial|final|anterior)/i;

/** Payment codes that start a bank description: "UPI/NAME/...", "NEFT-..." */
const CODES =
  /^(upi|imps|neft|rtgs|ach|nach|mmt|bil|onl|inft?|pos|vps|ips|atm|nfs|ecs|mb|bpay|bbps|payc|sepa|ideal|tikkie|bea|gea|ccv|trf|tfr|dd|so|fpo|fpi)$/i;

/** A short payee name taken from a bank description. */
export const payeeFromDescription = (lines: string[]) => {
  const tidy = (text: string) =>
    text
      .replace(/\b\S*\d{6,}\S*/g, " ") // reference numbers
      .replace(/\bX{2,}\S*/gi, " ") // masked account numbers
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 40)
      .trim();
  for (const line of lines) {
    const parts = line.split(/\s*[/]\s*|\s+-\s+|-(?=[A-Z])/);
    if (parts.length < 2 || !CODES.test(parts[0].trim())) continue;
    for (const part of parts.slice(1)) {
      const name = tidy(part);
      if (CODES.test(name) || !/\p{L}{3,}/u.test(name)) continue;
      if (/@/.test(part)) continue; // a UPI handle, not a name
      // The name can wrap ("UPI/Google" then "Pla/..."); a line of its own
      // that starts the same way holds it whole ("Google Pla").
      const whole = lines
        .map(tidy)
        .find(
          (other) =>
            other.length > name.length &&
            other.length <= name.length + 12 &&
            other.toLowerCase().startsWith(name.toLowerCase()) &&
            !other.includes("/"),
        );
      return whole ?? name;
    }
  }
  for (const line of lines) {
    if (/\btrxn\b|^(credit|debit|transfer)\s*$/i.test(line.trim())) continue;
    const name = tidy(line);
    if (/\p{L}{3,}/u.test(name)) return name;
  }
  return "";
};

interface Draft {
  page: number;
  y: number;
  date: string;
  dateUnclear: boolean;
  own: string[];
  extra: { y: number; text: string }[];
  amount: number;
  amountX: number;
  markedSign?: 1 | -1;
  /** Which of several figures was taken, when a row shows Debit and Credit. */
  columnSign?: 1 | -1;
  balance?: number;
}

export const parseStatement = (
  pages: PlacedText[][],
  options: StatementOptions = {},
): StatementRow[] => {
  // One statement uses one date order. Settle it from the whole file: a
  // date like 20/11 shows the day comes first. Only when no date settles
  // it does the person's own order decide (and those rows get a Check).
  const order = statementDateOrder(pages) ?? options.dateOrder;
  const settled = order !== undefined && order === statementDateOrder(pages);
  options = { ...options, dateOrder: order };
  const drafts: Draft[] = [];
  let debitX: number | undefined;
  let creditX: number | undefined;

  pages.forEach((items, page) => {
    const lines = linesOf(items);
    const loose: { y: number; height: number; text: string }[] = [];
    const pageDrafts: Draft[] = [];
    for (const line of lines) {
      const text = line.cells.map((cell) => cell.text.trim()).join("  ");
      if (isHeader(text)) {
        // Remember where the money-out and money-in columns start.
        for (const cell of line.cells) {
          if (DEBIT_WORDS.test(cell.text) && !CREDIT_WORDS.test(cell.text)) {
            debitX = cell.x;
          } else if (
            CREDIT_WORDS.test(cell.text) &&
            !DEBIT_WORDS.test(cell.text)
          ) {
            creditX = cell.x;
          }
        }
        continue;
      }
      // The date is one of the first cells (after a serial number, maybe).
      let dateAt = -1;
      let date: ReturnType<typeof findDate>;
      for (let i = 0; i < Math.min(3, line.cells.length); i++) {
        date = dateCell(line.cells[i].text, options.dateOrder);
        if (date) {
          dateAt = i;
          break;
        }
      }
      const money =
        dateAt >= 0
          ? line.cells
              .slice(dateAt + 1)
              .map((cell) => ({ cell, money: readMoney(cell.text) }))
              .filter((m) => m.money)
          : [];
      if (!date || money.length === 0) {
        // A lone page number is not part of any description.
        if (/^\d{1,3}$/.test(text)) continue;
        loose.push({ y: line.y, height: line.height, text });
        continue;
      }
      const own = line.cells
        .slice(dateAt + 1)
        .filter((cell) => !readMoney(cell.text))
        .map((cell) => cell.text.trim())
        // A second date (value date) or cheque number is not description.
        .filter((t) => !dateCell(t, options.dateOrder) && !/^\d+$/.test(t));
      let amountPick = money.length >= 2 ? money[money.length - 2] : money[0];
      let columnSign: 1 | -1 | undefined;
      // "Debit  Credit  Balance" with both shown: take the one that isn't 0.
      if (money.length >= 3) {
        const [first, second] = money.slice(-3, -1);
        if (first.money!.value === 0 && second.money!.value !== 0) {
          amountPick = second;
          columnSign = 1;
        } else if (second.money!.value === 0 && first.money!.value !== 0) {
          amountPick = first;
          columnSign = -1;
        }
      }
      pageDrafts.push({
        page,
        y: line.y,
        date: date.value,
        dateUnclear: date.confidence === "low" && !settled,
        own,
        extra: [],
        amount: amountPick.money!.value,
        amountX: amountPick.cell.x,
        markedSign: amountPick.money!.sign,
        columnSign,
        balance:
          money.length >= 2 ? money[money.length - 1].money!.value : undefined,
      });
    }
    // Description lines wrap around the dated line. A line between two rows
    // belongs to the row above it, except a line just above the next row
    // (banks often print the name there, the rest below the date).
    for (const line of loose) {
      const reach = Math.max(line.height, 8);
      const above = [...pageDrafts].reverse().find((d) => d.y > line.y);
      const below = pageDrafts.find((d) => d.y < line.y);
      let owner: Draft | undefined;
      if (below && line.y - below.y <= 1.5 * reach) owner = below;
      else if (above && above.y - line.y <= 4.5 * reach) owner = above;
      owner?.extra.push({ y: line.y, text: line.text });
    }
    drafts.push(...pageDrafts);
  });

  const signs = signsFromBalances(drafts);
  const rows: StatementRow[] = [];
  drafts.forEach((draft, i) => {
    const descriptionLines = [
      ...draft.extra.filter((e) => e.y > draft.y).map((e) => e),
      { y: draft.y, text: draft.own.join(" ") },
      ...draft.extra.filter((e) => e.y <= draft.y),
    ]
      .sort((a, b) => b.y - a.y)
      .map((e) => e.text.trim())
      .filter(Boolean);
    const description = descriptionLines.join(" ").replace(/\s+/g, " ");
    if (OPENING_OR_CLOSING.test(description)) return;
    // A sign printed on the row (Dr/Cr, minus) says what the bank meant,
    // whatever kind of account it is, so it comes first.
    let sign: 1 | -1 | undefined = draft.markedSign;
    let signFrom: StatementRow["signFrom"] = sign ? "marker" : undefined;
    if (sign === undefined && signs[i] !== undefined) {
      sign = signs[i];
      signFrom = "balance";
    }
    if (sign === undefined && draft.columnSign !== undefined) {
      sign = draft.columnSign;
      signFrom = "column";
    }
    if (sign === undefined && debitX !== undefined && creditX !== undefined) {
      sign =
        Math.abs(draft.amountX - creditX) < Math.abs(draft.amountX - debitX)
          ? 1
          : -1;
      signFrom = "column";
    }
    rows.push({
      index: rows.length,
      date: draft.date,
      dateUnclear: draft.dateUnclear,
      payee: payeeFromDescription(descriptionLines),
      description: description.slice(0, 250),
      amount: (sign ?? -1) * draft.amount,
      signSure: sign !== undefined,
      signFrom,
      balance: draft.balance,
    });
  });
  return rows;
};

/** Day first or month first, if any numeric date in the file shows it. */
const statementDateOrder = (
  pages: PlacedText[][],
): "DMY" | "MDY" | undefined => {
  let dayFirst = 0;
  let monthFirst = 0;
  for (const page of pages) {
    for (const item of page) {
      const m = item.text
        .trim()
        .match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
      if (!m) continue;
      if (+m[1] > 12 && +m[2] <= 12) dayFirst += 1;
      else if (+m[2] > 12 && +m[1] <= 12) monthFirst += 1;
    }
  }
  if (dayFirst === monthFirst) return undefined;
  return dayFirst > monthFirst ? "DMY" : "MDY";
};

const close = (a: number, b: number) => Math.abs(a - b) < 0.005;

/**
 * In or out for each row from the running balance. Statements run oldest
 * first or newest first, so both readings are tried and the one that
 * explains more rows wins.
 */
const signsFromBalances = (drafts: Draft[]): (1 | -1 | undefined)[] => {
  const signs: (1 | -1 | undefined)[] = drafts.map(() => undefined);
  let oldestFirst = 0;
  let newestFirst = 0;
  for (let i = 1; i < drafts.length; i++) {
    const [before, now] = [drafts[i - 1].balance, drafts[i].balance];
    if (before === undefined || now === undefined) continue;
    if (close(Math.abs(now - before), drafts[i].amount)) oldestFirst += 1;
    if (close(Math.abs(before - now), drafts[i - 1].amount)) newestFirst += 1;
  }
  if (oldestFirst === 0 && newestFirst === 0) return signs;
  if (oldestFirst === newestFirst) {
    // Both readings explain the same rows (repeated amounts, no opening
    // balance). The dates settle it; if they cannot, guess nothing.
    const first = drafts[0].date;
    const last = drafts[drafts.length - 1].date;
    if (first === last) return signs;
    if (first < last) oldestFirst += 1;
    else newestFirst += 1;
  }
  for (let i = 1; i < drafts.length; i++) {
    const [before, now] = [drafts[i - 1].balance, drafts[i].balance];
    if (before === undefined || now === undefined) continue;
    const change = now - before;
    if (oldestFirst >= newestFirst) {
      if (close(Math.abs(change), drafts[i].amount) && change !== 0) {
        signs[i] = change > 0 ? 1 : -1;
      }
    } else if (close(Math.abs(change), drafts[i - 1].amount) && change !== 0) {
      signs[i - 1] = change < 0 ? 1 : -1;
    }
  }
  // The first row (or last, newest first) has no row before it: its own
  // balance minus its amount either way gives a balance; nothing to compare.
  return signs;
};
