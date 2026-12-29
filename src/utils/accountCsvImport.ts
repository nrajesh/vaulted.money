import type { AccountType } from "@/types/dataProvider";
import { parseRobustAmount } from "@/utils/importUtils";

/**
 * Reading an accounts CSV (Accounts > Import, and the Local API's
 * `POST /ledgers/{id}/accounts/import`). Both go through
 * `readAccountCsvRows`, so the app and the API read a file the same way.
 */

/** One account read from a CSV row. */
export interface AccountCsvRow {
  name: string;
  currency?: string;
  startingBalance: number;
  remarks?: string;
  type: AccountType;
  /** Set from the "Hidden" column that Export writes. */
  hidden?: boolean;
  /** From the "Closed" and "Warn Below" columns that Export writes. */
  closed?: boolean;
  minBalance?: number;
}

/**
 * The decimal separator of a whole column of amounts, decided once for the
 * file so "1.300,00" and "1.300" in the same file are read the same way.
 * A value with both separators settles it ("3.697,61" → ","); otherwise the
 * one most values end with before two digits ("25,90" → ","). Returns
 * undefined when nothing in the file tells.
 */
export function resolveAmountDecimalSeparator(
  values: string[],
): "." | "," | undefined {
  let dots = 0;
  let commas = 0;
  for (const raw of values) {
    const value = raw.replace(/[^0-9.,]/g, "");
    const dot = value.lastIndexOf(".");
    const comma = value.lastIndexOf(",");
    if (dot > -1 && comma > -1) {
      if (comma > dot) commas += 10;
      else dots += 10;
    } else if (/,\d{1,2}$/.test(value)) {
      commas += 1;
    } else if (/\.\d{1,2}$/.test(value)) {
      dots += 1;
    }
  }
  if (dots === commas) return undefined;
  return dots > commas ? "." : ",";
}

const TYPE_WORDS: Record<string, AccountType> = {
  checking: "Checking",
  current: "Checking",
  savings: "Savings",
  saving: "Savings",
  "credit card": "Credit Card",
  "credit cards": "Credit Card",
  creditcard: "Credit Card",
  investment: "Investment",
  investments: "Investment",
  other: "Other",
};

/** An account type written in a column ("Savings", "investments"). */
export function accountTypeFromText(
  text: string | undefined,
): AccountType | undefined {
  if (!text) return undefined;
  return TYPE_WORDS[text.trim().toLowerCase()];
}

/**
 * A best guess from the account's name and group, for files with no type
 * column. The user can change it afterwards; anything unclear stays
 * Checking, as before.
 */
export function guessAccountType(name: string, group?: string): AccountType {
  const fromGroup = accountTypeFromText(group);
  if (fromGroup) return fromGroup;
  const text = `${group ?? ""} ${name}`.toLowerCase();
  if (/\bcredit ?card\b|\bcc\b/.test(text)) return "Credit Card";
  if (/\b(loan|debt|mortgage)s?\b/.test(text)) return "Other";
  if (
    /\b(invest\w*|brokerage|robo|stocks?|shares|securities|fund|etf|trading|pension)\b/.test(
      text,
    )
  )
    return "Investment";
  if (/\b(savings?|deposit|spaar\w*)\b/.test(text)) return "Savings";
  return "Checking";
}

/** The account fields an accounts CSV can fill. */
export type AccountCsvField =
  "name" | "currency" | "startingBalance" | "remarks" | "type" | "group";

/**
 * Column names each field is read from, best first. Compared ignoring case,
 * spaces and punctuation, so "account_name" and "ACCOUNT NAME" both match.
 * The first four are the names Export writes.
 */
export const ACCOUNT_CSV_ALIASES: Record<AccountCsvField, string[]> = {
  name: ["Account Name", "Account", "Name", "Account Title", "Title"],
  currency: ["Currency", "Currency Code", "Curr", "Ccy", "Cur"],
  startingBalance: [
    "Starting Balance",
    "Opening Balance",
    "Initial Balance",
    "Start Balance",
    "Balance",
    "Amount",
  ],
  remarks: [
    "Remarks",
    "Notes",
    "Note",
    "Description",
    "Memo",
    "Comments",
    "Comment",
    "Details",
  ],
  type: ["Type", "Account Type", "Kind"],
  group: ["Group Name", "Group", "Account Group", "Category"],
};

const normaliseHeader = (header: string) =>
  header.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Which CSV column each field comes from. A column is used for one field
 * only, and an exact alias wins over a later one.
 */
export function resolveAccountCsvColumns(
  headers: string[],
): Partial<Record<AccountCsvField, string>> {
  const columns: Partial<Record<AccountCsvField, string>> = {};
  const used = new Set<string>();
  for (const field of Object.keys(ACCOUNT_CSV_ALIASES) as AccountCsvField[]) {
    for (const alias of ACCOUNT_CSV_ALIASES[field]) {
      const match = headers.find(
        (header) =>
          !used.has(header) &&
          normaliseHeader(header) === normaliseHeader(alias),
      );
      if (match) {
        columns[field] = match;
        used.add(match);
        break;
      }
    }
  }
  return columns;
}

/**
 * Turns parsed CSV rows (header → text) into accounts. Column names are
 * matched loosely (see ACCOUNT_CSV_ALIASES). Rows without a name (such as a
 * totals line at the end of a spreadsheet export) are dropped. The account
 * type comes from a type column when it names a known type, otherwise from
 * the group column or the account's name. Throws when no column holds the
 * account name.
 *
 * `options.columns` replaces the matched columns (the column picker on the
 * Accounts page), and `options.decimalSeparator` the detected amount format.
 */
export function readAccountCsvRows(
  rows: Record<string, string | undefined>[],
  headers: string[],
  options: {
    columns?: Partial<Record<AccountCsvField, string>>;
    decimalSeparator?: "." | ",";
  } = {},
): {
  accounts: AccountCsvRow[];
  skipped: number;
  columns: Partial<Record<AccountCsvField, string>>;
  decimalSeparator?: "." | ",";
} {
  const columns = options.columns ?? resolveAccountCsvColumns(headers);
  if (!columns.name) {
    throw new MissingAccountNameColumnError(headers);
  }
  const cell = (
    row: Record<string, string | undefined>,
    field: AccountCsvField,
  ) => {
    const header = columns[field];
    return header ? row[header]?.trim() || undefined : undefined;
  };
  const separator =
    options.decimalSeparator ??
    resolveAmountDecimalSeparator(
      rows.map((row) => cell(row, "startingBalance") ?? "").filter(Boolean),
    );
  const accounts: AccountCsvRow[] = [];
  let skipped = 0;
  for (const row of rows) {
    const name = cell(row, "name");
    if (!name) {
      skipped++;
      continue;
    }
    const header = columns.remarks;
    // Only by their exact name: these columns come from our own Export.
    const exported = (column: string) => {
      const header = headers.find((h) => normaliseHeader(h) === column);
      return (header && row[header]?.trim()) || "";
    };
    const hidden = /^(yes|true|1)$/i.test(exported("hidden"));
    const closed = /^(yes|true|1)$/i.test(exported("closed"));
    const warnBelow = exported("warnbelow");
    accounts.push({
      name,
      currency: cell(row, "currency")?.toUpperCase(),
      startingBalance: parseRobustAmount(
        cell(row, "startingBalance") ?? "",
        separator,
      ),
      // Remarks keep their line breaks and spacing.
      remarks: header ? row[header] || undefined : undefined,
      type:
        accountTypeFromText(cell(row, "type")) ??
        guessAccountType(name, cell(row, "group")),
      ...(hidden && { hidden }),
      ...(closed && { closed }),
      ...(warnBelow && {
        minBalance: parseRobustAmount(warnBelow, separator),
      }),
    });
  }
  return { accounts, skipped, columns, decimalSeparator: separator };
}

/** The file has no column that could be the account name. */
export class MissingAccountNameColumnError extends Error {
  constructor(readonly found: string[]) {
    super(
      `CSV needs a column with the account name (${ACCOUNT_CSV_ALIASES.name.join(", ")})`,
    );
    this.name = "MissingAccountNameColumnError";
  }
}

const quoted = (text: string) => `"${text.replace(/"/g, '""')}"`;

/** The accounts file Export writes; `readAccountCsvRows` reads it back. */
export function accountsCsv(
  accounts: {
    name: string;
    currency?: string | null;
    starting_balance?: number | null;
    remarks?: string | null;
    type?: string | null;
    hidden?: boolean;
    closed?: boolean;
    min_balance?: number | null;
  }[],
): string {
  return [
    "Account Name,Currency,Starting Balance,Remarks,Hidden,Type,Closed,Warn Below",
    ...accounts.map((a) =>
      [
        quoted(a.name),
        a.currency || "USD",
        a.starting_balance || 0,
        quoted(a.remarks || ""),
        a.hidden ? "yes" : "",
        a.type || "Checking",
        a.closed ? "yes" : "",
        a.min_balance ?? "",
      ].join(","),
    ),
  ].join("\n");
}
