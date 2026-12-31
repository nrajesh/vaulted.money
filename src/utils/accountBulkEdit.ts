import type { Payee } from "@/components/dialogs/AddEditPayeeDialog";
import type { AccountBulkChange, AccountType } from "@/types/dataProvider";

/**
 * The form logic of Accounts > select > Edit (AccountBulkEditDialog): one
 * row per selected account, and the changes each row adds up to.
 */

/** One account's values in the form; numbers stay text while typed. */
export interface AccountBulkRow {
  type: AccountType;
  currency: string;
  startingBalance: string;
  creditLimit: string;
  hidden: boolean;
  closed: boolean;
  /** Empty for "not set". */
  minBalance: string;
}

export const rowFromAccount = (account: Payee): AccountBulkRow => ({
  type: account.type || "Checking",
  currency: account.currency || "",
  startingBalance: String(account.starting_balance ?? 0),
  creditLimit:
    account.credit_limit === undefined || account.credit_limit === null
      ? ""
      : String(account.credit_limit),
  hidden: !!account.hidden,
  closed: !!account.closed,
  minBalance:
    account.min_balance === undefined || account.min_balance === null
      ? ""
      : String(account.min_balance),
});

export const parseAccountNumber = (text: string): number | null => {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : NaN;
};

/**
 * What to save for one account: only the fields that changed. A credit limit
 * is saved only for credit cards; an emptied one is cleared.
 */
export function accountBulkChange(
  account: Payee,
  row: AccountBulkRow,
): AccountBulkChange["changes"] | "invalid" {
  const before = rowFromAccount(account);
  const changes: AccountBulkChange["changes"] = {};
  if (row.type !== before.type) changes.type = row.type;
  if (row.currency && row.currency !== before.currency)
    changes.currency = row.currency;
  if (row.hidden !== before.hidden) changes.hidden = row.hidden;
  if (row.closed !== before.closed) changes.closed = row.closed;
  const floor = parseAccountNumber(row.minBalance);
  if (Number.isNaN(floor)) return "invalid";
  if ((floor ?? undefined) !== (account.min_balance ?? undefined))
    changes.min_balance = floor ?? undefined;
  const balance = parseAccountNumber(row.startingBalance);
  if (balance === null || Number.isNaN(balance)) return "invalid";
  if (balance !== (account.starting_balance ?? 0))
    changes.starting_balance = balance;
  if (row.type === "Credit Card") {
    const limit = parseAccountNumber(row.creditLimit);
    if (limit !== null && (Number.isNaN(limit) || limit < 0)) return "invalid";
    const limitBefore = account.credit_limit ?? undefined;
    const limitAfter = limit ?? undefined;
    if (limitAfter !== limitBefore) changes.credit_limit = limitAfter;
  }
  return changes;
}
