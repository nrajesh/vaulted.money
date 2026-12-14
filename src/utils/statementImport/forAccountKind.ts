import type { StatementRow } from "./parseStatement";

/**
 * The parser reads a running balance as money held. On a credit card the
 * balance is money owed, so a rising balance is spending: rows whose
 * direction came from the balance are flipped. Printed signs (Dr/Cr, minus)
 * and columns already say what the bank meant and stay as they are.
 */
export const forAccountKind = (
  rows: StatementRow[],
  isCard: boolean,
): StatementRow[] =>
  isCard
    ? rows.map((row) =>
        row.signFrom === "balance" ? { ...row, amount: -row.amount } : row,
      )
    : rows;
