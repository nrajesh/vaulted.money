import type { Transaction } from "@/types/dataProvider";

/** A transfer link that joins two rows (not the "split-" groups). */
export const isLinkedTransfer = (transaction: {
  transfer_id?: string | null;
}): boolean =>
  !!(transaction.transfer_id && !transaction.transfer_id.startsWith("split-"));

/**
 * The account on the other side of a linked transfer. Entries linked by hand
 * or imported can have no payee text at all: a transfer has no payee, its
 * "payee" is the other account. Returns null when this is not a linked
 * transfer or the other row is not in `all`.
 */
export function transferCounterpartyAccount(
  transaction: { id?: string; transfer_id?: string | null },
  all: ReadonlyArray<Pick<Transaction, "id" | "transfer_id" | "account">>,
): string | null {
  if (!isLinkedTransfer(transaction)) return null;
  // The other account, not just another row: every repeat of a scheduled
  // transfer carries the same link.
  const own = all.find((row) => row.id === transaction.id)?.account;
  const other = all.find(
    (row) =>
      row.transfer_id === transaction.transfer_id &&
      row.id !== transaction.id &&
      row.account !== own,
  );
  return other?.account || null;
}

/**
 * The row on the other side of a linked transfer, or undefined. Rows linked by
 * Detect transfers keep the bank's wording as their payee, so the link is the
 * only sure way to the other account.
 */
export const transferOtherSide = <
  T extends Pick<Transaction, "transfer_id" | "account">,
>(
  transaction: Pick<Transaction, "transfer_id" | "account">,
  all: ReadonlyArray<T>,
): T | undefined =>
  isLinkedTransfer(transaction)
    ? all.find(
        (row) =>
          row.transfer_id === transaction.transfer_id &&
          row.account !== transaction.account,
      )
    : undefined;

/** Builds the lookup once for a list, instead of scanning it per row. */
export function buildTransferCounterparts(
  all: ReadonlyArray<Pick<Transaction, "id" | "transfer_id" | "account">>,
): Map<string, { id: string; account: string }[]> {
  const byLink = new Map<string, { id: string; account: string }[]>();
  for (const row of all) {
    if (!isLinkedTransfer(row)) continue;
    const list = byLink.get(row.transfer_id as string) ?? [];
    list.push({ id: row.id, account: row.account });
    byLink.set(row.transfer_id as string, list);
  }
  return byLink;
}
