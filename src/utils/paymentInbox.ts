import { parseRobustAmount } from "@/utils/importUtils";

/** A payment waiting for the person to check and save it. */
export interface WaitingPayment {
  id: string;
  /** As the shortcut handed it over, possibly with a currency sign. */
  amount: string;
  payee: string;
  card: string;
  date: string;
  /** Money received; otherwise it was spent. */
  income?: boolean;
  /** Ids of further notes of this same payment (see `mergeRepeats`). */
  repeats?: string[];
}

/** Notes this close together, alike in everything, are one payment. */
const REPEAT_MINUTES = 10;

/** "Corner BakeryCorner Bakery": some terminals' names arrive written twice. */
const writtenOnce = (name: string) => {
  const text = name.trim();
  const half = text.slice(0, text.length / 2);
  return half.length >= 5 && half + half === text ? half.trim() : text;
};

const SEPARATE_KEY = "paymentsKeptSeparate";

/** Notes the person said are payments of their own. Kept on this phone only. */
const separateNotes = (): string[] => {
  try {
    const ids = JSON.parse(localStorage.getItem(SEPARATE_KEY) ?? "[]");
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

/** Shows these notes each on their own from now on, not as one payment. */
export const keepSeparate = (ids: string[]) => {
  try {
    // Only the newest: dealt-with notes never come back.
    const all = [...new Set([...separateNotes(), ...ids])].slice(-200);
    localStorage.setItem(SEPARATE_KEY, JSON.stringify(all));
  } catch {
    // Not remembered; they are shown as one again after a restart.
  }
};

/**
 * Paying with a watch can run the card automation twice, so one payment is
 * noted twice. Those are shown once, and dealt with together. Only for card
 * notes: the same expense noted twice by hand may well be two. Two coffees on
 * one card look the same, so the person can split them (`keepSeparate`).
 */
export const mergeRepeats = (noted: WaitingPayment[]): WaitingPayment[] => {
  const kept: WaitingPayment[] = [];
  const separate = new Set(separateNotes());
  for (const raw of noted) {
    const payment = { ...raw, payee: writtenOnce(raw.payee) };
    const first = kept.find(
      (other) =>
        !!payment.card &&
        !separate.has(payment.id) &&
        !separate.has(other.id) &&
        other.card === payment.card &&
        other.amount === payment.amount &&
        other.payee === payment.payee &&
        !!other.income === !!payment.income &&
        Math.abs(Date.parse(other.date) - Date.parse(payment.date)) <=
          REPEAT_MINUTES * 60_000,
    );
    if (first) first.repeats = [...(first.repeats ?? []), payment.id];
    else kept.push(payment);
  }
  return kept;
};

interface PastEntry {
  vendor?: string;
  category?: string;
  sub_category?: string | null;
  date: string;
}

// Which account each card was last saved to. Kept on this device only, because
// only this phone's shortcut knows these card names.
const storageKey = (ledgerId: string) => `cardAccounts_${ledgerId}`;

const readCards = (ledgerId: string): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(storageKey(ledgerId)) ?? "{}");
  } catch {
    return {};
  }
};

export const rememberCardAccount = (
  ledgerId: string,
  card: string,
  account: string,
) => {
  if (!card || !account) return;
  localStorage.setItem(
    storageKey(ledgerId),
    JSON.stringify({
      ...readCards(ledgerId),
      [card.toLowerCase()]: account,
    }),
  );
};

/** The account to suggest for a card, or "" for the person to choose. */
export const accountForCard = (
  ledgerId: string,
  card: string,
  accounts: { name: string }[],
): string => {
  if (!card) return "";
  const named = (name?: string) =>
    accounts.find((a) => a.name.toLowerCase() === name?.toLowerCase())?.name;
  return named(readCards(ledgerId)[card.toLowerCase()]) ?? named(card) ?? "";
};

export const paymentAmount = (payment: WaitingPayment) =>
  Math.abs(parseRobustAmount(payment.amount));

/** What the transaction form starts with. */
export const draftFromPayment = (
  payment: WaitingPayment,
  account: string,
  history: PastEntry[],
) => {
  const wanted = payment.payee.trim().toLowerCase();
  const last = history
    .filter((t) => wanted && t.vendor?.toLowerCase() === wanted)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const paid = new Date(payment.date);
  const day = [paid.getFullYear(), paid.getMonth() + 1, paid.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
  return {
    date: `${day}T12:00:00`,
    account,
    vendor: last?.vendor ?? payment.payee.trim(),
    category: last?.category ?? "",
    sub_category: last?.sub_category ?? undefined,
    remarks: "",
    amount: (payment.income ? 1 : -1) * paymentAmount(payment),
    singleSided: true,
  };
};
