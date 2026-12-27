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
}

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
