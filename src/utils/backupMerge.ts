import type {
  Account,
  Budget,
  Category,
  Ledger,
  ScheduledTransaction,
  SubCategory,
  Transaction,
  Vendor,
} from "@/types/dataProvider";

/** A backup's records, rewritten so they can sit beside the existing ones. */
export interface BackupRows {
  ledgers: Ledger[];
  transactions: Transaction[];
  scheduled_transactions: ScheduledTransaction[];
  budgets: Budget[];
  vendors: Vendor[];
  accounts: Account[];
  categories: Category[];
  sub_categories: SubCategory[];
  /** Old transaction id -> new one, so attached bills follow (spec 036). */
  transactionIds: Record<string, string>;
}

type Row = Record<string, unknown>;

const SINGLE_LEDGER_NAME = "Imported ledger";
const nameKey = (name: string) => name.trim().toLowerCase();

/** "X", then "X (01)", "X (02)"; names are compared as ledgers compare them. */
export function uniqueLedgerName(name: string, taken: string[]): string {
  const used = new Set(taken.map(nameKey));
  const trimmed = name.trim();
  if (!used.has(nameKey(trimmed))) return trimmed;
  const stem = trimmed.replace(/ \(\d{2,}\)$/, "");
  for (let n = 1; ; n++) {
    const candidate = `${stem} (${String(n).padStart(2, "0")})`;
    if (!used.has(nameKey(candidate))) return candidate;
  }
}

/**
 * Gives every ledger and record in a backup a new id, keeping the references
 * between them, so adding it can never overwrite anything already stored
 * (the file may well come from this device). Throws before anything is
 * written when the data is not a backup.
 */
export function prepareBackupForAdding(
  data: unknown,
  takenNames: string[],
  newId: () => string,
): BackupRows {
  const source = data as Record<string, unknown> | null;
  if (!source || !Array.isArray(source.transactions)) {
    throw new Error("Invalid data format");
  }
  const list = (key: string) =>
    (Array.isArray(source[key]) ? source[key] : []) as Row[];

  const ids = new Map<unknown, string>();
  /** The same old id always becomes the same new one. */
  const mapped = (old: unknown) => {
    if (!old) return old;
    if (!ids.has(old)) ids.set(old, newId());
    return ids.get(old)!;
  };

  const ownerOf = (row: Row) => row.ledger_id || row.user_id;
  let sourceLedgers = list("ledgers");
  const hasLedgerList = sourceLedgers.length > 0;
  if (!hasLedgerList) {
    // A single-ledger export holds records but no ledger.
    const account = list("accounts")[0];
    const owner = [
      ...list("transactions"),
      ...list("accounts"),
      ...list("categories"),
    ].map(ownerOf)[0];
    sourceLedgers = [
      {
        id: owner ?? "",
        name: SINGLE_LEDGER_NAME,
        currency: account?.currency || "EUR",
        icon: "wallet",
      },
    ];
  }

  const taken = [...takenNames];
  const ledgerIds = new Map<unknown, string>();
  const now = new Date().toISOString();
  const ledgers = sourceLedgers.map((ledger) => {
    const id = newId();
    ledgerIds.set(ledger.id, id);
    const name = uniqueLedgerName(
      String(ledger.name || SINGLE_LEDGER_NAME),
      taken,
    );
    taken.push(name);
    return { created_at: now, last_accessed: now, ...ledger, id, name };
  }) as unknown as Ledger[];

  const rows = <T>(key: string, extra: (row: Row) => Row = () => ({})) =>
    list(key).flatMap((row) => {
      const owner = hasLedgerList ? ledgerIds.get(ownerOf(row)) : ledgers[0].id;
      // A record of a ledger the file does not contain has nowhere to go.
      if (!owner) return [];
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { ledger_id, user_id, ...rest } = row;
      return [
        { ...rest, ...extra(row), id: mapped(row.id), user_id: owner } as T,
      ];
    });

  /** Transfer detection treats "split-" transfer ids as not yet linked. */
  const transferId = (old: unknown) =>
    typeof old === "string" && old.startsWith("split-")
      ? `split-${mapped(old)}`
      : mapped(old);
  const ref = (
    row: Row,
    key: string,
    map: (old: unknown) => unknown = mapped,
  ) => (row[key] ? { [key]: map(row[key]) } : {});

  return {
    ledgers,
    transactions: rows<Transaction>("transactions", (r) => ({
      ...ref(r, "transfer_id", transferId),
      ...ref(r, "recurrence_id"),
    })),
    scheduled_transactions: rows<ScheduledTransaction>(
      "scheduled_transactions",
      (r) => ref(r, "transfer_id", transferId),
    ),
    budgets: rows<Budget>("budgets", (r) => ({
      ...ref(r, "category_id"),
      ...ref(r, "sub_category_id"),
    })),
    vendors: rows<Vendor>("vendors", (r) => ref(r, "account_id")),
    accounts: rows<Account>("accounts"),
    categories: rows<Category>("categories"),
    sub_categories: rows<SubCategory>("sub_categories", (r) =>
      ref(r, "category_id"),
    ),
    transactionIds: Object.fromEntries(
      list("transactions")
        .filter((r) => typeof r.id === "string" && ids.has(r.id))
        .map((r) => [r.id as string, ids.get(r.id)!]),
    ),
  };
}
