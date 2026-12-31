import { addDays, differenceInCalendarDays, parseISO } from "date-fns";
import { formatDateToYYYYMMDD, roundAmount } from "@/lib/utils";
import {
  notYetRecorded,
  projectScheduledTransactions,
} from "@/utils/forecasting";
import type { ScheduledTransaction, Transaction } from "@/types/dataProvider";

/*
 * What is coming to each account, and whether it still has the money for it.
 *
 * Judged by the balance at the end of a day, never after each entry: with a
 * salary and a rent on one day, the order they were saved in would otherwise
 * decide whether there is a warning.
 */

/** Accounts look one week ahead; a payment is marked up to a month ahead. */
export const ACCOUNT_DAYS = 7;
export const PAYMENT_DAYS = 31;
/** A payment this close is marked even when there is money enough. */
export const SOON_DAYS = 3;
/** "Close to the limit": less than this share is left above it. */
const CLOSE_SHARE = 0.1;

export interface LimitedAccount {
  id: string;
  name: string;
  type?: string | null;
  currency?: string | null;
  starting_balance?: number | null;
  running_balance?: number | null;
  credit_limit?: number | null;
  min_balance?: number | null;
  closed?: boolean;
}

export type WarningLevel = "red" | "amber";

type Entry = Pick<Transaction, "id" | "date" | "account" | "vendor" | "amount">;

export interface AccountOutlook {
  /** The first payment of the coming week. */
  next: { vendor: string; days: number; amount: number } | null;
  level: WarningLevel | null;
  limit: number | null;
  /** The balance the warning is about, and its day; null for today's. */
  balance: number;
  day: string | null;
}

export interface PaymentOutlook {
  days: number;
  level: WarningLevel | null;
  /** What the account holds at the end of that day, for a red one. */
  balance: number;
  limit: number | null;
}

const keyOf = (name: string) => name.trim().toLowerCase();
const dayOf = (date: string) => date.slice(0, 10);

/**
 * The balance an account should not go below; null when there is nothing to
 * warn about. Unless the person set one it is 0, for a credit card its credit
 * limit, and for a loan (an account that starts below zero) none at all, or it
 * would always be red.
 */
export function accountLimit(account: LimitedAccount): number | null {
  if (account.closed) return null;
  if (account.min_balance !== undefined && account.min_balance !== null)
    return account.min_balance;
  if (account.type === "Credit Card")
    return account.credit_limit ? -account.credit_limit : null;
  if (account.type === "Other" && (account.starting_balance ?? 0) < 0)
    return null;
  return 0;
}

/** Everything dated after today up to `days` ahead, schedules included. */
export function upcomingEntries(
  transactions: Transaction[],
  schedules: ScheduledTransaction[],
  now: Date,
  days: number,
): Transaction[] {
  const today = formatDateToYYYYMMDD(now);
  const last = formatDateToYYYYMMDD(addDays(now, days));
  return [
    ...transactions.filter(
      ({ date }) => dayOf(date) > today && dayOf(date) <= last,
    ),
    ...notYetRecorded(
      projectScheduledTransactions(
        schedules,
        addDays(now, 1),
        addDays(now, days),
      ),
      transactions,
    ),
  ];
}

/** Per account, its balance at the end of each day that something is due. */
function closingBalances(accounts: LimitedAccount[], upcoming: Entry[]) {
  const byAccount = new Map<string, Map<string, number>>();
  const oldest = [...upcoming].sort((a, b) =>
    dayOf(a.date).localeCompare(dayOf(b.date)),
  );
  const running = new Map(
    accounts.map((a) => [keyOf(a.name), a.running_balance ?? 0]),
  );
  const currencies = new Map(accounts.map((a) => [keyOf(a.name), a.currency]));
  for (const { account, amount, date } of oldest) {
    const key = keyOf(account);
    const before = running.get(key);
    if (before === undefined) continue;
    const after = roundAmount(before + amount, currencies.get(key));
    running.set(key, after);
    if (!byAccount.has(key)) byAccount.set(key, new Map());
    byAccount.get(key)!.set(dayOf(date), after);
  }
  return byAccount;
}

/** Each account's next payment and warning, by account id. */
export function accountOutlooks(
  accounts: LimitedAccount[],
  /** From `upcomingEntries` for `ACCOUNT_DAYS`. */
  upcoming: Entry[],
  now: Date,
): Map<string, AccountOutlook> {
  const closings = closingBalances(accounts, upcoming);
  const firstPayment = new Map<string, Entry>();
  for (const entry of upcoming) {
    const key = keyOf(entry.account);
    const first = firstPayment.get(key);
    if (entry.amount < 0 && (!first || dayOf(entry.date) < dayOf(first.date)))
      firstPayment.set(key, entry);
  }
  return new Map(
    accounts.map((account) => {
      const key = keyOf(account.name);
      const payment = firstPayment.get(key);
      const limit = accountLimit(account);
      const balance = roundAmount(
        account.running_balance ?? 0,
        account.currency,
      );
      const outlook: AccountOutlook = {
        next: payment
          ? {
              vendor: payment.vendor,
              days: differenceInCalendarDays(parseISO(payment.date), now),
              amount: Math.abs(payment.amount),
            }
          : null,
        level: null,
        limit,
        balance,
        day: null,
      };
      if (limit === null) return [account.id, outlook];

      const days: [string | null, number][] = [
        [null, balance],
        ...(closings.get(key) ?? []),
      ];
      const below = days.find(([, value]) => value < limit);
      const [day, value] =
        below ?? days.reduce((low, each) => (each[1] < low[1] ? each : low));
      const margin = Math.max(Math.abs(balance), Math.abs(limit)) * CLOSE_SHARE;
      return [
        account.id,
        {
          ...outlook,
          day,
          balance: value,
          level: below ? "red" : value - limit < margin ? "amber" : null,
        },
      ];
    }),
  );
}

/** How soon each entry still to come is, and its warning, by entry id. */
export function paymentOutlooks(
  accounts: LimitedAccount[],
  /** From `upcomingEntries` for `PAYMENT_DAYS`. */
  upcoming: Entry[],
  now: Date,
): Map<string, PaymentOutlook> {
  const closings = closingBalances(accounts, upcoming);
  const limits = new Map(accounts.map((a) => [keyOf(a.name), accountLimit(a)]));
  return new Map(
    upcoming.map((entry) => {
      const key = keyOf(entry.account);
      const limit = limits.get(key) ?? null;
      const balance = closings.get(key)?.get(dayOf(entry.date)) ?? 0;
      const days = differenceInCalendarDays(parseISO(entry.date), now);
      const level: WarningLevel | null =
        entry.amount >= 0
          ? null
          : limit !== null && balance < limit
            ? "red"
            : days <= SOON_DAYS
              ? "amber"
              : null;
      return [entry.id, { days, level, balance, limit }];
    }),
  );
}
