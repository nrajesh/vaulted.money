/** What decides where an account sits in lists and pickers. */
export interface OrderedAccount {
  name: string;
  type?: string | null;
  sort_order?: number;
  hidden?: boolean;
  closed?: boolean;
}

/** The group an account is listed under: its type, or Closed. */
export const CLOSED_GROUP = "Closed";
export const accountGroup = (account: OrderedAccount) =>
  account.closed ? CLOSED_GROUP : account.type || "Other";

/**
 * Closed ones last, then by type, then the order the person chose (accounts never moved come after
 * the moved ones, by name).
 */
export const compareAccounts = (a: OrderedAccount, b: OrderedAccount) =>
  Number(!!a.closed) - Number(!!b.closed) ||
  accountGroup(a).localeCompare(accountGroup(b)) ||
  (a.sort_order ?? Number.MAX_SAFE_INTEGER) -
    (b.sort_order ?? Number.MAX_SAFE_INTEGER) ||
  a.name.localeCompare(b.name);

/** Pickers follow the same order, with hidden and then closed ones last. */
export const compareForPicking = (a: OrderedAccount, b: OrderedAccount) =>
  Number(!!a.closed) - Number(!!b.closed) ||
  Number(!!a.hidden) - Number(!!b.hidden) ||
  compareAccounts(a, b);

/**
 * The type group's ids after moving one account a place up or down among the
 * ones on screen; null when it is already at that end.
 */
export function movedOrder<T extends OrderedAccount & { id: string }>(
  accounts: T[],
  id: string,
  step: -1 | 1,
  isShown: (account: T) => boolean,
): string[] | null {
  const moving = accounts.find((account) => account.id === id);
  if (!moving) return null;
  const group = accounts
    .filter((account) => accountGroup(account) === accountGroup(moving))
    .sort(compareAccounts);
  const shown = group.filter(isShown);
  const neighbour = shown[shown.findIndex((a) => a.id === id) + step];
  if (!neighbour) return null;
  const ids = group.map((account) => account.id);
  const from = ids.indexOf(id);
  const to = ids.indexOf(neighbour.id);
  [ids[from], ids[to]] = [ids[to], ids[from]];
  return ids;
}

/** The type group's ids after dragging one account onto another of its type. */
export function draggedOrder<T extends OrderedAccount & { id: string }>(
  accounts: T[],
  id: string,
  targetId: string,
): string[] | null {
  const moving = accounts.find((account) => account.id === id);
  if (!moving || id === targetId) return null;
  const ids = accounts
    .filter((account) => accountGroup(account) === accountGroup(moving))
    .sort(compareAccounts)
    .map((account) => account.id);
  const to = ids.indexOf(targetId);
  if (to < 0) return null;
  ids.splice(ids.indexOf(id), 1);
  ids.splice(to, 0, id);
  return ids;
}
