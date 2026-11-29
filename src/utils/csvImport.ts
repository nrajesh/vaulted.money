import type { DataProvider, TidyUpResult } from "@/types/dataProvider";
import {
  parseImportedData,
  uniqueSubCategoryPairs,
  type ImportConfig,
  type ParsedTransaction,
} from "./csvUtils";

/**
 * Parses mapped CSV rows for a ledger. A row without a currency takes its
 * account's, else `fallbackCurrency`. `ledgerId` is null for a new ledger.
 */
export async function csvTransactions(
  provider: DataProvider,
  ledgerId: string | null,
  rows: Record<string, unknown>[],
  config: ImportConfig,
  fallbackCurrency: string,
): Promise<ParsedTransaction[]> {
  const currencies = new Map<string, string>();
  if (ledgerId) {
    const accounts = new Map(
      (await provider.getAllAccounts(ledgerId)).map((a) => [a.id, a.currency]),
    );
    for (const vendor of await provider.getAllVendors(ledgerId)) {
      const currency = vendor.account_id && accounts.get(vendor.account_id);
      if (currency) currencies.set(vendor.name, currency);
    }
  }
  return parseImportedData(
    rows.map((row) => ({
      ...row,
      Currency: row.Currency || currencies.get(String(row.Account ?? "")),
    })),
    config,
    fallbackCurrency,
  );
}

type CsvRow = Pick<
  ParsedTransaction,
  "account" | "vendor" | "category" | "currency"
> & { sub_category?: string | null };

/**
 * Writes the transactions of a CSV import into one ledger. "replace" swaps the
 * ledger's transactions only; recurring transactions and budgets stay.
 * Nothing is cleared unless there is something to put in its place.
 */
export async function writeCsvImport<T extends CsvRow>(
  provider: DataProvider,
  ledgerId: string,
  transactions: T[],
  options: { mode: "append" | "replace"; removeUnused: boolean },
): Promise<{
  imported: number;
  tidied: TidyUpResult | null;
  /** The rows were imported, but the tidy-up after them did not run. */
  tidyFailed?: boolean;
}> {
  if (transactions.length === 0) {
    throw new Error("No valid transactions found");
  }

  // One at a time, so that a repeated name is never created twice.
  const accounts = new Map(
    transactions.map((t) => [t.account, t.currency] as const),
  );
  for (const [name, currency] of accounts) {
    await provider.ensurePayeeExists(name, true, ledgerId, { currency });
  }
  for (const name of new Set(transactions.map((t) => t.vendor))) {
    await provider.ensurePayeeExists(name, false, ledgerId);
  }
  for (const name of new Set(transactions.map((t) => t.category))) {
    await provider.ensureCategoryExists(name, ledgerId);
  }
  const pairs = uniqueSubCategoryPairs(
    transactions.map((t) => ({
      Category: t.category,
      "Sub Category": t.sub_category ?? "",
    })),
  );
  for (const pair of pairs) {
    const categoryId = await provider.ensureCategoryExists(
      pair.category,
      ledgerId,
    );
    if (categoryId) {
      await provider.ensureSubCategoryExists(
        pair.subCategory,
        categoryId,
        ledgerId,
      );
    }
  }

  const rows = transactions.map((t) => ({
    ...t,
    user_id: ledgerId,
  })) as unknown as Parameters<DataProvider["addMultipleTransactions"]>[0];
  if (options.mode === "replace") {
    await provider.replaceTransactions(ledgerId, rows);
  } else {
    await provider.addMultipleTransactions(rows);
  }

  const imported = transactions.length;
  if (!options.removeUnused) return { imported, tidied: null };
  try {
    return {
      imported,
      tidied: await provider.removeUnusedEntities(ledgerId),
    };
  } catch (error) {
    // The import is saved; reporting it as failed would invite a second one.
    console.error("Tidy-up failed", error);
    return { imported, tidied: null, tidyFailed: true };
  }
}
