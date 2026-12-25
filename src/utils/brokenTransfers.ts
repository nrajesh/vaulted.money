import type { Transaction } from "@/types/dataProvider";

type AccountCurrency = { name: string; currency?: string | null };

export interface BrokenTransfer {
  leaving: Transaction;
  arriving: Transaction;
}

const currencyOf = (t: Transaction, accounts: AccountCurrency[]) =>
  accounts.find((a) => a.name === t.account)?.currency || t.currency;

/**
 * Linked transfers that cannot be right: both sides move money the same way,
 * or a side is not in its account's currency. Older versions saved such pairs.
 */
export function findBrokenTransfers(
  transactions: Transaction[],
  accounts: AccountCurrency[],
): BrokenTransfer[] {
  const pairs = new Map<string, Transaction[]>();
  for (const t of transactions) {
    if (!t.transfer_id || t.transfer_id.startsWith("split-")) continue;
    pairs.set(t.transfer_id, [...(pairs.get(t.transfer_id) ?? []), t]);
  }

  return [...pairs.values()]
    .filter((legs) => legs.length === 2)
    .filter(
      ([a, b]) =>
        Math.sign(a.amount) === Math.sign(b.amount) ||
        [a, b].some((t) => t.currency !== currencyOf(t, accounts)),
    )
    .map((legs) => {
      // Money leaves from the negative side; when the signs cannot tell, from
      // the side saved first.
      const [first, second] = [...legs].sort(
        (a, b) =>
          Math.sign(a.amount) - Math.sign(b.amount) ||
          (a.created_at || "").localeCompare(b.created_at || ""),
      );
      return { leaving: first, arriving: second };
    });
}

/** Both sides as they should be, given what really arrived. */
export function repairedLegs(
  { leaving, arriving }: BrokenTransfer,
  received: number,
  accounts: AccountCurrency[],
): Transaction[] {
  return [
    {
      ...leaving,
      amount: -Math.abs(leaving.amount),
      currency: currencyOf(leaving, accounts),
    },
    {
      ...arriving,
      amount: Math.abs(received),
      currency: currencyOf(arriving, accounts),
    },
  ];
}
