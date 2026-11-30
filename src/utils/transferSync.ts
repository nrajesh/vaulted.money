import type { Transaction } from "@/types/dataProvider";
import { formatDateToYYYYMMDD } from "@/lib/utils";

const sameDay = (a: string, b: string) =>
  a === b || formatDateToYYYYMMDD(a) === formatDateToYYYYMMDD(b);

/**
 * What the other side of a linked transfer becomes when one side is saved.
 * Shared by the edit window and the API.
 *
 * Only what the save changed is carried across: linked entries (imports, or
 * pairs linked by hand) may have their own payee text, notes and categories.
 */
export function syncTransferLeg(
  before: Transaction,
  after: Transaction,
  other: Transaction,
  accountNames: ReadonlySet<string>,
  receivingAmount?: number,
): Transaction {
  const next: Transaction = { ...other };

  if (!sameDay(before.date, after.date)) next.date = after.date;
  if (before.category !== after.category) next.category = after.category;
  if ((before.sub_category || "") !== (after.sub_category || "")) {
    next.sub_category = after.sub_category;
  }
  if ((before.remarks || "") !== (after.remarks || "")) {
    next.remarks = after.remarks;
  }

  // A newly chosen payee moves the other side only if it names an account.
  if (before.vendor !== after.vendor && accountNames.has(after.vendor)) {
    next.account = after.vendor;
  }
  // The other side's payee follows a moved account only if it named it.
  if (before.account !== after.account && other.vendor === before.account) {
    next.vendor = after.account;
  }

  if (receivingAmount) {
    // An amount given for the other side, e.g. across currencies.
    const magnitude = Math.abs(receivingAmount);
    next.amount = after.amount < 0 ? magnitude : -magnitude;
  } else if (
    before.amount !== after.amount &&
    other.currency === after.currency
  ) {
    next.amount = -after.amount;
  }

  return next;
}
