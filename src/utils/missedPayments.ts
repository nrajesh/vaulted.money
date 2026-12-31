import type {
  DataProvider,
  ScheduledTransaction,
  Transaction,
} from "@/types/dataProvider";
import { formatDateToYYYYMMDD, toStoredDate } from "@/lib/utils";
import { recordAdded } from "@/utils/changeHistory";
import { recordedMatcher } from "@/utils/forecasting";

/*
 * Scheduled payments whose day passed while the app was closed. They are kept
 * on the schedule (`missed_dates`), so they sync with it, until the person
 * says whether each one was paid.
 */

export interface MissedPayment {
  /** For a transfer, the side the money leaves. */
  schedule: ScheduledTransaction;
  /** The other side of a transfer: the account and amount that arrive. */
  pair?: ScheduledTransaction;
  /** yyyy-MM-dd */
  day: string;
}

const daysOf = (schedule: ScheduledTransaction) => [
  ...new Set((schedule.missed_dates ?? []).map(formatDateToYYYYMMDD)),
];

const pairOf = (
  schedule: ScheduledTransaction,
  schedules: ScheduledTransaction[],
) =>
  schedules.find(
    (other) =>
      !!schedule.transfer_id &&
      other.transfer_id === schedule.transfer_id &&
      other.id !== schedule.id,
  );

/** Every missed day that is kept, a transfer's once. */
const waitingPayments = (schedules: ScheduledTransaction[]): MissedPayment[] =>
  schedules.flatMap((schedule) => {
    const days = daysOf(schedule);
    if (!days.length) return [];
    const pair = pairOf(schedule, schedules);
    // A transfer is two schedules; ask once, on the side the money leaves.
    const asked = pair && schedule.amount > 0 ? daysOf(pair) : [];
    return days
      .filter((day) => !asked.includes(day))
      .map((day) => ({ schedule, ...(pair && { pair }), day }));
  });

/**
 * The ones that are not in the books after all: posted by the schedule or a
 * transfer's other half (on another device, say), or typed in by hand. An
 * entry typed in by hand stands for one payment, the first that fits.
 */
function notRecorded(
  payments: MissedPayment[],
  transactions: Transaction[],
  schedules: ScheduledTransaction[],
): MissedPayment[] {
  const known = new Set(schedules.map(({ id }) => id));
  const posted = new Set<string>();
  const byHand: Transaction[] = [];
  for (const entry of transactions) {
    // What another schedule posted is that schedule's payment, however equal.
    if (entry.recurrence_id && known.has(entry.recurrence_id))
      posted.add(`${entry.recurrence_id} ${formatDateToYYYYMMDD(entry.date)}`);
    else byHand.push(entry);
  }
  const isByHand = recordedMatcher(byHand);
  return payments.filter(({ schedule, pair, day }) => {
    if ([schedule.id, pair?.id].some((id) => posted.has(`${id} ${day}`)))
      return false;
    const payment = { ...schedule, date: toStoredDate(day) };
    // A schedule made from a detected transfer can hold the bank's wording,
    // and so can the entry when it came from a statement.
    return !(
      (pair && isByHand({ ...payment, vendor: pair.account })) ||
      isByHand(payment)
    );
  });
}

/** The missed payments still to be answered, newest first. */
export function missedPayments(
  schedules: ScheduledTransaction[],
  transactions: Transaction[],
  now: Date = new Date(),
): MissedPayment[] {
  const today = formatDateToYYYYMMDD(now);
  // Later than today only when the device's clock was ahead.
  const open = waitingPayments(schedules).filter(({ day }) => day <= today);
  if (!open.length) return [];
  return notRecorded(open, transactions, schedules).sort(
    (a, b) =>
      b.day.localeCompare(a.day) ||
      a.schedule.vendor.localeCompare(b.schedule.vendor),
  );
}

/** The entries one day of a schedule stands for: one, or a transfer's two. */
async function entriesFor(
  dp: DataProvider,
  schedule: ScheduledTransaction,
  pair: ScheduledTransaction | undefined,
  day: string,
): Promise<Omit<Transaction, "id" | "created_at">[]> {
  const ledgerId = schedule.user_id;
  const entry = {
    user_id: ledgerId,
    date: toStoredDate(day),
    account: schedule.account,
    // Schedules made from a detected transfer can hold the bank's wording.
    vendor: pair?.account ?? schedule.vendor,
    category: schedule.category,
    sub_category: schedule.sub_category,
    amount: schedule.amount,
    currency: schedule.currency,
    remarks: schedule.remarks || "",
    is_scheduled_origin: true,
    recurrence_id: schedule.id,
  };
  const isTransfer =
    !!pair ||
    (!schedule.single_sided &&
      (await dp.checkIfPayeeIsAccount(schedule.vendor, ledgerId)));
  if (!isTransfer) return [entry];

  const transfer = { transfer_id: crypto.randomUUID(), category: "Transfer" };
  return [
    { ...entry, ...transfer },
    {
      ...entry,
      ...transfer,
      account: entry.vendor,
      vendor: entry.account,
      amount: pair?.amount ?? -entry.amount,
      currency:
        pair?.currency ?? (await dp.getAccountCurrency(entry.vendor, ledgerId)),
    },
  ];
}

/**
 * Answers missed payments: `add` records each on the day it was due, otherwise
 * they are left out. Either way they are not asked about again. One that is
 * already recorded is answered without adding it a second time. All or
 * nothing, so an entry can never be saved with its question still open.
 * What was added is one entry in Change history, where undo asks again.
 */
export async function settleMissed(
  dp: DataProvider,
  ledgerId: string,
  answers: { scheduleId: string; day: string }[],
  add: boolean,
): Promise<{ settled: number }> {
  const added: Transaction[] = [];
  const result = await dp.allOrNothing(async () => {
    let settled = 0;
    // Looked up once, before anything is added: two equal payments answered
    // together are two payments, not one recorded twice.
    const recorded = new Set<string>();
    if (add) {
      const schedules = await dp.getScheduledTransactions(ledgerId);
      const keysOf = ({ schedule, pair, day }: MissedPayment) =>
        [schedule.id, pair?.id].map((id) => `${id} ${day}`);
      const asked = new Set(
        answers.map(({ scheduleId, day }) => `${scheduleId} ${day}`),
      );
      const isAsked = (payment: MissedPayment) =>
        keysOf(payment).some((key) => asked.has(key));
      const waiting = waitingPayments(schedules);
      // An entry typed in by hand stands for an equal payment that was not
      // asked about first: the list hides that one and shows the one answered.
      const inOrder = [
        ...waiting.filter((payment) => !isAsked(payment)),
        ...waiting.filter(isAsked),
      ];
      const missing = new Set(
        notRecorded(inOrder, await dp.getTransactions(ledgerId), schedules),
      );
      for (const payment of inOrder)
        if (!missing.has(payment))
          keysOf(payment).forEach((k) => recorded.add(k));
    }
    for (const { scheduleId, day } of answers) {
      const schedules = await dp.getScheduledTransactions(ledgerId);
      const schedule = schedules.find((s) => s.id === scheduleId);
      const isDay = (date: string) => formatDateToYYYYMMDD(date) === day;
      if (!schedule?.missed_dates?.some(isDay)) continue;
      const pair = pairOf(schedule, schedules);
      if (add && !recorded.has(`${scheduleId} ${day}`)) {
        for (const entry of await entriesFor(dp, schedule, pair, day))
          added.push(await dp.addTransaction(entry));
      }
      for (const side of [schedule, pair]) {
        if (!side?.missed_dates) continue;
        await dp.updateScheduledTransaction({
          ...side,
          missed_dates: side.missed_dates.filter((date) => !isDay(date)),
        });
      }
      settled += 1;
    }
    return { settled };
  });
  if (added.length)
    await recordAdded(dp, { ledgerId, action: "missed_payments" }, added);
  return result;
}
