import { newestFirst } from "@/utils/transactionOrder";
import { planSchedule } from "@/utils/scheduleUtils";
import { readCurrencyState } from "@/api/currencySettings";
import { prepareBackupForAdding } from "@/utils/backupMerge";
import { planTidyUp, withIncoming } from "@/utils/tidyUpPlan";
import type { Table } from "dexie";
import {
  DataProvider,
  Transaction,
  TidyUpResult,
  Budget,
  Vendor,
  Category,
  Account,
  ScheduledTransaction,
  SubCategory,
  Ledger,
  BackupConfig,
  SAFETY_BACKUP_LIMIT,
  type SafetyBackup,
  type SafetyBackupSummary,
  AIProvider,
  AccountDetailsChanges,
  AccountBulkChange,
  NameConflictError,
  type Attachment,
  type AttachmentInfo,
} from "../types/dataProvider";
import {
  CHANGE_ROW_LIMIT,
  CHANGE_RUN_LIMIT,
  type ChangeRun,
} from "@/types/changeHistory";
import { db } from "@/lib/dexieDB";
import {
  secretsAreSecure,
  secretsAvailable,
  secretsReady,
  setSecretVerified,
} from "@/lib/secureSecrets";
import { removeAiApiKeyFromStorage } from "@/constants/aiApiKeyStorage";
import { withoutFolderBookmark } from "@/utils/folderBookmark";
import {
  backupConfigsForRestore,
  backupPasswordSecret,
  forgetBackupPassword,
  providersWithChangedAddress,
  storeBackupPasswordVerified,
  withoutBackupPasswordIfSecure,
  withStoredBackupPassword,
  withoutAiKeyFields,
  withoutBackupPassword,
} from "@/utils/backupSecrets";
import { v4 as uuidv4 } from "uuid";

/** Tables a transaction delete touches, so its bill goes in the same step. */
const ATTACHMENT_TABLES = [
  db.transactions,
  db.attachments,
  db.attachment_files,
];

/** Matches rows whose `user_id` (the ledger id) is `ledgerId`. */
const isInLedger =
  (ledgerId: string | undefined) => (row: { user_id?: string }) =>
    row.user_id === ledgerId;

/** Budgets that track a vendor or account by name. */
const isPayeeBudget = (budget: Budget) =>
  budget.budget_scope === "account" || budget.budget_scope === "vendor";

const requireName = (rawName: string): string => {
  const name = rawName.trim();
  if (!name) throw new Error("Name is required");
  return name;
};

/**
 * Adds the currencies and exchange rates a backup brings that this device
 * does not have yet. The device's own values win.
 */
const addMissingCurrencies = (data: Record<string, unknown>) => {
  const read = <T>(key: string): T | null => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
    } catch {
      return null;
    }
  };
  try {
    type Entry = string | { code: string };
    const code = (entry: Entry) =>
      typeof entry === "string" ? entry : entry.code;
    const current = read<Entry[]>("active_currencies");
    const incoming = data.active_currencies;
    if (Array.isArray(incoming)) {
      // With no list of its own the device is showing the default one.
      const own: Entry[] = current ?? readCurrencyState().currencies;
      const have = new Set(own.map(code));
      const extra = (incoming as Entry[]).filter((e) => !have.has(code(e)));
      if (extra.length > 0) {
        localStorage.setItem(
          "active_currencies",
          JSON.stringify([...own, ...extra]),
        );
      }
    }
    if (data.currency_exchange_rates) {
      localStorage.setItem(
        "currency_exchange_rates",
        JSON.stringify({
          ...(data.currency_exchange_rates as Record<string, number>),
          ...read<Record<string, number>>("currency_exchange_rates"),
        }),
      );
    }
  } catch (e) {
    console.error("Failed to import currencies", e);
  }
};

export class LocalDataProvider implements DataProvider {
  // Ledgers
  async getLedgers(): Promise<Ledger[]> {
    return await db.ledgers.orderBy("last_accessed").reverse().toArray();
  }

  async addLedger(
    ledger: Omit<Ledger, "id" | "created_at" | "last_accessed">,
  ): Promise<Ledger> {
    const name = requireName(ledger.name);
    return await db.transaction("rw", db.ledgers, async () => {
      await this.assertLedgerNameFree(name);
      const newLedger: Ledger = {
        ...ledger,
        name,
        id: uuidv4(),
        created_at: new Date().toISOString(),
        last_accessed: new Date().toISOString(),
      };
      await db.ledgers.add(newLedger);
      return newLedger;
    });
  }

  async updateLedger(ledger: Ledger): Promise<void> {
    await db.transaction("rw", db.ledgers, async () => {
      const existing = await db.ledgers.get(ledger.id);
      // Only a rename is checked, so ledgers that already shared a name
      // before names had to be unique can still be opened and edited.
      if (existing?.name === ledger.name) {
        await db.ledgers.put(ledger);
        return;
      }
      const name = requireName(ledger.name);
      await this.assertLedgerNameFree(name, ledger.id);
      await db.ledgers.put({ ...ledger, name });
    });
  }

  /**
   * Ledgers are separate books to the user, so two may not share a name.
   * Like the ledger dialog, this ignores case and surrounding spaces.
   */
  private async assertLedgerNameFree(
    name: string,
    ledgerIdToIgnore?: string,
  ): Promise<void> {
    const wanted = name.toLowerCase();
    const clash = await db.ledgers
      .filter(
        (other) =>
          other.id !== ledgerIdToIgnore &&
          other.name.trim().toLowerCase() === wanted,
      )
      .first();
    if (clash) {
      throw new NameConflictError(
        `A ledger named "${clash.name}" already exists`,
      );
    }
  }

  async deleteLedger(id: string): Promise<void> {
    // Avoid large transaction block to prevent deadlocks with other active queries (e.g. live queries).
    // Delete data sequentially.

    // 1. Delete all related data first
    await db.transactions.where("user_id").equals(id).delete();
    await db.scheduled_transactions.where("user_id").equals(id).delete();
    await db.budgets.where("user_id").equals(id).delete();
    await db.vendors.where("user_id").equals(id).delete();
    await db.accounts.where("user_id").equals(id).delete();
    await db.categories.where("user_id").equals(id).delete();
    await db.sub_categories.where("user_id").equals(id).delete();
    await db.change_runs.where("ledger_id").equals(id).delete();
    await this.deleteAttachmentsWhere("ledger_id", [id]);

    // 2. Delete the ledger itself last
    await db.ledgers.delete(id);
  }

  // Transactions
  async getTransactions(ledgerId: string): Promise<Transaction[]> {
    if (ledgerId) {
      const rows = await db.transactions
        .where("user_id")
        .equals(ledgerId)
        .toArray();
      return rows.sort(newestFirst);
    }
    // Fallback for migration/empty state
    return await db.transactions.orderBy("date").reverse().toArray();
  }

  async getTransactionById(id: string): Promise<Transaction | undefined> {
    return await db.transactions.get(id);
  }

  async getTransactionsByTransferId(
    transferId: string,
  ): Promise<Transaction[]> {
    return await db.transactions
      .where("transfer_id")
      .equals(transferId)
      .toArray();
  }

  async addTransaction(
    transaction: Omit<Transaction, "id" | "created_at">,
  ): Promise<Transaction> {
    const ledgerId = transaction.user_id || "local-user";

    // Ensure category exists
    if (transaction.category) {
      const catId = await this.ensureCategoryExists(
        transaction.category,
        ledgerId,
      );

      // Ensure sub-category exists if provided
      if (transaction.sub_category && catId) {
        await this.ensureSubCategoryExists(
          transaction.sub_category,
          catId,
          ledgerId,
        );
      }
    }

    const currency =
      transaction.currency ||
      (await this.getAccountCurrency(transaction.account, ledgerId));

    // Ensure Vendor/Payee exists
    if (transaction.vendor) {
      await this.ensurePayeeExists(transaction.vendor, false, ledgerId, {
        currency,
      });
    }

    // Ensure Account exists
    if (transaction.account) {
      await this.ensurePayeeExists(transaction.account, true, ledgerId, {
        currency,
      });
    }

    const newTransaction: Transaction = {
      ...transaction,
      currency,
      id: uuidv4(),
      created_at: new Date().toISOString(),
    };
    await db.transactions.add(newTransaction);
    return newTransaction;
  }

  async addRepeatingTransactions(
    rows: Omit<Transaction, "id" | "created_at">[],
    now: Date = new Date(),
  ): Promise<Transaction[]> {
    return await db.transaction("rw", db.tables, async () => {
      const saved: Transaction[] = [];
      for (const row of rows) {
        saved.push(await this.addTransaction(row));
      }
      await this.startRepeating(
        saved.map((t) => t.id),
        now,
      );
      return (await db.transactions.bulkGet(
        saved.map((t) => t.id),
      )) as Transaction[];
    });
  }

  async startRepeating(ids: string[], now: Date = new Date()): Promise<void> {
    await db.transaction("rw", db.tables, async () => {
      const found = await db.transactions.bulkGet(ids);
      // A link to a schedule that is gone does not count.
      const linked = await db.scheduled_transactions.bulkGet(
        found.map((t) => t?.recurrence_id || ""),
      );
      const rows = found.filter((t, i) => t && !linked[i]) as Transaction[];
      const pair = rows.length > 1 ? uuidv4() : null;
      for (const row of rows) {
        const plan = planSchedule(
          {
            date: row.date,
            frequency: row.recurrence_frequency,
            endDate: row.recurrence_end_date,
          },
          now,
        );
        if (!plan) continue;
        const schedule = await this.addScheduledTransaction({
          ...plan,
          user_id: row.user_id,
          account: row.account,
          // A transfer's payee is its other account. Rows linked by Detect
          // transfers still carry the bank's wording.
          vendor:
            (pair && rows.find((r) => r.account !== row.account)?.account) ||
            row.vendor,
          category: row.category,
          sub_category: row.sub_category ?? null,
          amount: row.amount,
          currency: row.currency,
          remarks: row.remarks ?? null,
          transfer_id: pair,
          // A lone row is a payment even when its payee is named like an
          // account; without this the schedule would post a transfer.
          ...(!pair &&
            (await this.checkIfPayeeIsAccount(row.vendor, row.user_id)) && {
              single_sided: true,
            }),
        });
        await db.transactions.update(row.id, { recurrence_id: schedule.id });
      }
    });
  }

  async addMultipleTransactions(
    transactions: Omit<Transaction, "id" | "created_at">[],
  ): Promise<Transaction[]> {
    const newTransactions: Transaction[] = transactions.map((t) => ({
      ...t,
      id: uuidv4(),
      created_at: new Date().toISOString(),
    }));

    await db.transactions.bulkAdd(newTransactions);
    return newTransactions;
  }

  async updateTransaction(transaction: Transaction): Promise<void> {
    const ledgerId = transaction.user_id || "local-user";

    // Ensure category/sub-category exist
    if (transaction.category) {
      const catId = await this.ensureCategoryExists(
        transaction.category,
        ledgerId,
      );
      if (transaction.sub_category && catId) {
        await this.ensureSubCategoryExists(
          transaction.sub_category,
          catId,
          ledgerId,
        );
      }
    }

    await db.transactions.put(transaction);
  }

  async deleteTransaction(id: string): Promise<void> {
    await this.deleteTransactionsWithAttachments([id]);
  }

  async deleteMultipleTransactions(ids: string[]): Promise<void> {
    await this.deleteTransactionsWithAttachments(ids);
  }

  async deleteTransactionByTransferId(transferId: string): Promise<void> {
    await db.transaction("rw", ATTACHMENT_TABLES, async () => {
      const transactionsToDelete = await db.transactions
        .where("transfer_id")
        .equals(transferId)
        .toArray();
      await this.deleteTransactionsWithAttachments(
        transactionsToDelete.map((t) => t.id),
      );
    });
  }

  /** Deletes transactions and their attachments together. */
  private async deleteTransactionsWithAttachments(ids: string[]) {
    if (ids.length === 0) return;
    await db.transaction("rw", ATTACHMENT_TABLES, async () => {
      await db.transactions.bulkDelete(ids);
      await this.deleteAttachmentsWhere("transaction_id", ids);
    });
  }

  /** Deletes attachments (details and bytes) by transaction or ledger id. */
  private async deleteAttachmentsWhere(
    index: "transaction_id" | "ledger_id",
    values: string[],
  ) {
    await db.transaction(
      "rw",
      [db.attachments, db.attachment_files],
      async () => {
        const ids = (await db.attachments
          .where(index)
          .anyOf(values)
          .primaryKeys()) as string[];
        if (ids.length === 0) return;
        await db.attachments.bulkDelete(ids);
        await db.attachment_files.bulkDelete(ids);
      },
    );
  }

  async clearTransactions(ledgerId: string): Promise<void> {
    await db.transaction("rw", ATTACHMENT_TABLES, async () => {
      await db.transactions.where("user_id").equals(ledgerId).delete();
      await this.deleteAttachmentsWhere("ledger_id", [ledgerId]);
    });
  }

  /**
   * After a restore, keeps the attachments whose transaction came back (same
   * id, same ledger) and drops the rest, so no file is left without a
   * transaction. Reads details only, never file bytes.
   */
  private async removeOrphanAttachments(ledgerId?: string) {
    const attachments = ledgerId
      ? db.attachments.where("ledger_id").equals(ledgerId)
      : db.attachments.toCollection();
    const infos = await attachments.toArray();
    if (infos.length === 0) return;
    const transactionIds = [...new Set(infos.map((a) => a.transaction_id))];
    const found = await db.transactions.bulkGet(transactionIds);
    const surviving = new Map(
      found
        .filter((t): t is Transaction => Boolean(t))
        .map((t) => [t.id, t.user_id]),
    );
    const orphans = infos
      .filter((a) => surviving.get(a.transaction_id) !== a.ledger_id)
      .map((a) => a.id);
    if (orphans.length > 0) {
      await db.attachments.bulkDelete(orphans);
      await db.attachment_files.bulkDelete(orphans);
    }
  }

  // Attachments
  async saveAttachment(
    attachment: Omit<Attachment, "id" | "created_at" | "ledger_id">,
  ): Promise<AttachmentInfo> {
    return db.transaction("rw", ATTACHMENT_TABLES, async () => {
      const transaction = await db.transactions.get(attachment.transaction_id);
      if (!transaction) throw new Error("Transaction not found");
      await this.deleteAttachmentsWhere("transaction_id", [
        attachment.transaction_id,
      ]);
      const { data, ...details } = attachment;
      const info: AttachmentInfo = {
        ...details,
        id: uuidv4(),
        ledger_id: transaction.user_id,
        created_at: new Date().toISOString(),
      };
      await db.attachments.add(info);
      await db.attachment_files.add({ id: info.id, data });
      return info;
    });
  }

  async getAttachment(transactionId: string): Promise<Attachment | undefined> {
    const info = await db.attachments
      .where("transaction_id")
      .equals(transactionId)
      .first();
    if (!info) return undefined;
    const file = await db.attachment_files.get(info.id);
    // Details without bytes count as missing, never as a broken file.
    return file ? { ...info, data: file.data } : undefined;
  }

  async listAttachmentTransactionIds(
    transactionIds: string[],
  ): Promise<string[]> {
    if (transactionIds.length === 0) return [];
    const keys = await db.attachments
      .where("transaction_id")
      .anyOf(transactionIds)
      .keys();
    return [...new Set(keys.map(String))];
  }

  async findAttachmentsByHash(
    ledgerId: string,
    sha256: string,
  ): Promise<AttachmentInfo[]> {
    return db.attachments
      .where("sha256")
      .equals(sha256)
      .filter((a) => a.ledger_id === ledgerId)
      .toArray();
  }

  async deleteAttachment(transactionId: string): Promise<void> {
    await this.deleteAttachmentsWhere("transaction_id", [transactionId]);
  }

  async listAttachmentInfos(): Promise<AttachmentInfo[]> {
    return db.attachments.toArray();
  }

  async listAttachmentsWithoutFile(): Promise<AttachmentInfo[]> {
    const infos = await db.attachments.toArray();
    const have = new Set(
      (await db.attachment_files.toCollection().primaryKeys()) as string[],
    );
    return infos.filter((info) => !have.has(info.id));
  }

  async getAttachmentFile(id: string): Promise<ArrayBuffer | undefined> {
    return (await db.attachment_files.get(id))?.data;
  }

  async putAttachmentFile(id: string, data: ArrayBuffer): Promise<boolean> {
    return db.transaction(
      "rw",
      [db.attachments, db.attachment_files],
      async () => {
        if (!(await db.attachments.get(id))) return false;
        await db.attachment_files.put({ id, data });
        return true;
      },
    );
  }

  async syncAttachmentRows(infos: AttachmentInfo[]): Promise<void> {
    await db.transaction("rw", ATTACHMENT_TABLES, async () => {
      const wanted = new Map(infos.map((info) => [info.id, info]));
      const existing = await db.attachments.toArray();
      const gone = existing
        .filter((row) => !wanted.has(row.id))
        .map((row) => row.id);
      await db.attachments.bulkDelete(gone);
      await db.attachment_files.bulkDelete(gone);
      const have = new Set(existing.map((row) => row.id));
      for (const info of infos) {
        if (have.has(info.id)) continue;
        const transaction = await db.transactions.get(info.transaction_id);
        if (!transaction) continue;
        // One bill per transaction: a newer one replaces the old.
        await this.deleteAttachmentsWhere("transaction_id", [transaction.id]);
        await db.attachments.add(info);
      }
    });
  }

  async exportAttachments(
    ledgerId?: string,
  ): Promise<{ info: AttachmentInfo; data: ArrayBuffer }[]> {
    const infos = ledgerId
      ? await db.attachments.where("ledger_id").equals(ledgerId).toArray()
      : await db.attachments.toArray();
    const files = await db.attachment_files.bulkGet(infos.map((a) => a.id));
    // Details whose bytes are gone are left out: never a broken file.
    return infos.flatMap((info, i) =>
      files[i] ? [{ info, data: files[i]!.data }] : [],
    );
  }

  async restoreAttachments(
    items: { info: AttachmentInfo; data: ArrayBuffer }[],
    transactionIdMap?: Record<string, string>,
  ): Promise<{ restored: number; not_found: number }> {
    let restored = 0;
    let notFound = 0;
    // One bill at a time, so a large backup never holds every file twice.
    for (const { info, data } of items) {
      const transactionId = transactionIdMap
        ? transactionIdMap[info.transaction_id]
        : info.transaction_id;
      const transaction = transactionId
        ? await db.transactions.get(transactionId)
        : undefined;
      if (!transaction) {
        notFound += 1;
        continue;
      }
      await db.transaction("rw", ATTACHMENT_TABLES, async () => {
        await this.deleteAttachmentsWhere("transaction_id", [transaction.id]);
        // Added ledgers get new ids throughout, so their bills do too.
        const id =
          transactionIdMap || (await db.attachment_files.get(info.id))
            ? uuidv4()
            : info.id;
        await db.attachments.add({
          ...info,
          id,
          transaction_id: transaction.id,
          ledger_id: transaction.user_id,
        });
        await db.attachment_files.add({ id, data });
      });
      restored += 1;
    }
    return { restored, not_found: notFound };
  }

  async getAttachmentStorage(
    ledgerId: string,
  ): Promise<{ count: number; size_bytes: number }> {
    const infos = await db.attachments
      .where("ledger_id")
      .equals(ledgerId)
      .toArray();
    return {
      count: infos.length,
      size_bytes: infos.reduce((sum, a) => sum + a.size_bytes, 0),
    };
  }

  async replaceTransactions(
    ledgerId: string,
    transactions: Omit<Transaction, "id" | "created_at">[],
  ): Promise<void> {
    await db.transaction("rw", ATTACHMENT_TABLES, async () => {
      await this.clearTransactions(ledgerId);
      await this.addMultipleTransactions(
        transactions.map((t) => ({ ...t, user_id: ledgerId })),
      );
    });
  }

  async clearBudgets(ledgerId: string): Promise<void> {
    await db.budgets.where("user_id").equals(ledgerId).delete();
  }

  async clearScheduledTransactions(ledgerId: string): Promise<void> {
    await db.scheduled_transactions.where("user_id").equals(ledgerId).delete();
  }

  async removeUnusedEntities(
    ledgerId: string,
    options: Parameters<DataProvider["removeUnusedEntities"]>[1] = {},
  ): Promise<TidyUpResult> {
    if (options.incoming && !options.dryRun) {
      throw new Error("incoming rows can only be previewed");
    }
    return db.transaction(
      "rw",
      [
        db.transactions,
        db.vendors,
        db.categories,
        db.sub_categories,
        db.scheduled_transactions,
        db.budgets,
      ],
      async () => {
        const inThisLedger = <T>(table: Table<T>) =>
          table.where("user_id").equals(ledgerId).toArray();
        const stored = {
          transactions: await inThisLedger(db.transactions),
          vendors: await inThisLedger(db.vendors),
          categories: await inThisLedger(db.categories),
          subCategories: await inThisLedger(db.sub_categories),
          scheduled: await inThisLedger(db.scheduled_transactions),
          budgets: await inThisLedger(db.budgets),
        };
        const plan = planTidyUp(
          options.incoming ? withIncoming(stored, options.incoming) : stored,
          options.now ?? new Date(),
        );

        if (!options.dryRun) {
          await db.vendors.bulkDelete(plan.vendors.map((v) => v.id));
          await db.categories.bulkDelete(plan.categories.map((c) => c.id));
          await db.sub_categories.bulkDelete(
            plan.subCategories.map((s) => s.id),
          );
          await db.scheduled_transactions.bulkPut(plan.endedSchedules);
          await db.budgets.bulkDelete(plan.budgets.map((b) => b.id));
        }

        return {
          vendors: plan.vendors.map((v) => v.name).sort(),
          categories: plan.categories.map((c) => c.name).sort(),
          sub_categories: plan.subCategories.map((s) => s.name).sort(),
          schedules_ended: plan.endedSchedules.length,
          budgets_removed: plan.budgets.length,
        };
      },
    );
  }

  // Scheduled Transactions
  async getScheduledTransactions(
    ledgerId: string,
  ): Promise<ScheduledTransaction[]> {
    return await db.scheduled_transactions
      .where("user_id")
      .equals(ledgerId)
      .reverse()
      .sortBy("date");
  }

  async getScheduledTransactionById(
    id: string,
  ): Promise<ScheduledTransaction | undefined> {
    return await db.scheduled_transactions.get(id);
  }

  async addScheduledTransaction(
    transaction: Omit<ScheduledTransaction, "id" | "created_at">,
  ): Promise<ScheduledTransaction> {
    const ledgerId = transaction.user_id || "local-user";

    // Ensure category/sub-category exist
    if (transaction.category) {
      const catId = await this.ensureCategoryExists(
        transaction.category,
        ledgerId,
      );
      if (transaction.sub_category && catId) {
        await this.ensureSubCategoryExists(
          transaction.sub_category,
          catId,
          ledgerId,
        );
      }
    }

    const newTransaction: ScheduledTransaction = {
      ...transaction,
      id: uuidv4(),
      created_at: new Date().toISOString(),
    };
    await db.scheduled_transactions.add(newTransaction);
    return newTransaction;
  }

  async updateScheduledTransaction(
    transaction: ScheduledTransaction,
  ): Promise<void> {
    const ledgerId = transaction.user_id || "local-user";

    // Ensure category/sub-category exist
    if (transaction.category) {
      const catId = await this.ensureCategoryExists(
        transaction.category,
        ledgerId,
      );
      if (transaction.sub_category && catId) {
        await this.ensureSubCategoryExists(
          transaction.sub_category,
          catId,
          ledgerId,
        );
      }
    }

    await db.scheduled_transactions.put(transaction);
  }

  async allOrNothing<T>(work: () => Promise<T>): Promise<T> {
    return db.transaction("rw", db.tables, work);
  }

  async deleteScheduledTransaction(id: string): Promise<void> {
    await this.deleteMultipleScheduledTransactions([id]);
  }

  async deleteMultipleScheduledTransactions(ids: string[]): Promise<void> {
    await db.transaction("rw", db.tables, async () => {
      await db.scheduled_transactions.bulkDelete(ids);
      // What it already posted stays, as ordinary entries: a link left behind
      // made them still ask about "current and future".
      await db.transactions
        .where("recurrence_id")
        .anyOf(ids)
        .modify((row) => {
          row.recurrence_id = null;
          row.recurrence_frequency = undefined;
          row.recurrence_end_date = undefined;
          row.is_scheduled_origin = false;
          // The note the app used to fill in itself; it is not true any more.
          if (row.remarks === "Recurring") row.remarks = "";
        });
    });
  }

  // Payees/Vendors/Accounts
  async ensurePayeeExists(
    name: string,
    isAccount: boolean,
    ledgerId: string,
    options?: {
      currency?: string;
      startingBalance?: number;
      remarks?: string;
      type?: Account["type"];
      creditLimit?: number;
      hidden?: boolean;
      closed?: boolean;
      minBalance?: number;
    },
  ): Promise<string | null> {
    if (!name) return null;
    const trimmedName = name.trim();

    const vendor = await db.vendors
      .where("[user_id+name]")
      .equals([ledgerId, trimmedName])
      .first();

    if (vendor) {
      if (isAccount) {
        let accountId = vendor.account_id;
        if (!accountId) {
          accountId = uuidv4();
          await db.accounts.add({
            id: accountId,
            user_id: ledgerId,
            currency:
              options?.currency || (await this.ledgerCurrency(ledgerId)),
            starting_balance: options?.startingBalance || 0,
            remarks:
              options?.remarks ||
              `Auto-created account for vendor: ${trimmedName}`,
            created_at: new Date().toISOString(),
            type: options?.type || "Checking",
            credit_limit: options?.creditLimit,
            ...(options?.hidden && { hidden: true }),
            ...(options?.closed && { closed: true }),
            min_balance: options?.minBalance,
          });
          await db.vendors.update(vendor.id, {
            is_account: true,
            account_id: accountId,
          });
        }
      }
      return vendor.id;
    } else {
      let accountId: string | null = null;
      if (isAccount) {
        accountId = uuidv4();
        await db.accounts.add({
          id: accountId,
          user_id: ledgerId,
          currency: options?.currency || (await this.ledgerCurrency(ledgerId)),
          starting_balance: options?.startingBalance || 0,
          remarks:
            options?.remarks ||
            `Auto-created account for vendor: ${trimmedName}`,
          created_at: new Date().toISOString(),
          type: options?.type || "Checking",
          credit_limit: options?.creditLimit,
          ...(options?.hidden && { hidden: true }),
          ...(options?.closed && { closed: true }),
          min_balance: options?.minBalance,
        });
      }

      const newVendorId = uuidv4();
      await db.vendors.add({
        id: newVendorId,
        user_id: ledgerId,
        name: trimmedName,
        is_account: isAccount,
        account_id: accountId,
      });
      return newVendorId;
    }
  }

  async checkIfPayeeIsAccount(
    name: string,
    ledgerId: string,
  ): Promise<boolean> {
    const vendor = await db.vendors
      .where({ user_id: ledgerId, name: name })
      .first();
    return !!vendor?.is_account;
  }

  async getAccountCurrency(
    accountName: string,
    ledgerId: string,
  ): Promise<string> {
    const vendor = await db.vendors
      .where("[user_id+name]")
      .equals([ledgerId, (accountName || "").trim()])
      .first();
    const account = vendor?.account_id
      ? await db.accounts.get(vendor.account_id)
      : undefined;
    return account?.currency || (await this.ledgerCurrency(ledgerId));
  }

  /** The currency for money whose own currency nobody has stated. */
  private async ledgerCurrency(ledgerId: string): Promise<string> {
    const ledger = await db.ledgers.get(ledgerId);
    return ledger?.currency || "USD";
  }

  async getAllVendors(ledgerId: string): Promise<Vendor[]> {
    return await db.vendors.where("user_id").equals(ledgerId).toArray();
  }

  async getVendorByName(
    name: string,
    ledgerId: string,
  ): Promise<Vendor | undefined> {
    return await db.vendors.where({ user_id: ledgerId, name: name }).first();
  }

  /*
   * Merges keep the target and move past transactions onto it. The
   * merged-away names' recurring transactions and budgets are deleted rather
   * than moved: with duplicates there is no telling which schedule or budget
   * the user still wants, and moving them could double-count.
   */
  async mergePayees(
    targetName: string,
    sourceNames: string[],
    ledgerId: string,
  ): Promise<void> {
    // Listing the target as a source would otherwise delete it.
    const sources = sourceNames.filter((name) => name !== targetName);
    if (sources.length === 0) return;
    const isSource = (name: string | null | undefined) =>
      !!name && sources.includes(name);
    const inLedger = isInLedger(ledgerId);

    await db.transaction(
      "rw",
      [
        db.transactions,
        db.vendors,
        db.accounts,
        db.scheduled_transactions,
        db.budgets,
      ],
      async () => {
        const target = await db.vendors
          .where("[user_id+name]")
          .equals([ledgerId, targetName])
          .first();
        if (!target) throw new Error(`Vendor "${targetName}" was not found`);

        await db.transactions
          .where("user_id")
          .equals(ledgerId)
          .and((t) => isSource(t.account))
          .modify({ account: targetName });
        await db.transactions
          .where("user_id")
          .equals(ledgerId)
          .and((t) => isSource(t.vendor))
          .modify({ vendor: targetName });

        await db.scheduled_transactions
          .filter(
            (scheduled) =>
              inLedger(scheduled) &&
              (isSource(scheduled.account) || isSource(scheduled.vendor)),
          )
          .delete();
        await db.budgets
          .filter(
            (budget) =>
              inLedger(budget) &&
              isPayeeBudget(budget) &&
              isSource(budget.budget_scope_name),
          )
          .delete();

        const sourceVendors = await db.vendors
          .where("[user_id+name]")
          .anyOf(sources.map((name) => [ledgerId, name]))
          .toArray();
        const accountIdsToDelete = sourceVendors
          .map((v) => v.account_id)
          .filter((id): id is string => !!id);
        await db.vendors.bulkDelete(sourceVendors.map((v) => v.id));
        if (accountIdsToDelete.length > 0) {
          await db.accounts.bulkDelete(accountIdsToDelete);
        }
      },
    );
  }

  async renamePayee(vendorId: string, newName: string): Promise<void> {
    const name = requireName(newName);
    await db.transaction(
      "rw",
      [db.vendors, db.transactions, db.scheduled_transactions, db.budgets],
      async () => {
        await this.renamePayeeRecords(await this.requireVendor(vendorId), name);
      },
    );
  }

  async deletePayee(id: string): Promise<void> {
    await db.transaction(
      "rw",
      [db.vendors, db.accounts, db.scheduled_transactions, db.budgets],
      async () => {
        const vendor = await db.vendors.get(id);
        if (!vendor) return;
        const { name } = vendor;
        const inLedger = isInLedger(vendor.user_id);

        await db.vendors.delete(id);
        if (vendor.account_id) {
          await db.accounts.delete(vendor.account_id);
        }

        // A recurring transaction would recreate the vendor on its next run,
        // and a budget for it could never match again. Past transactions
        // keep the name.
        await db.scheduled_transactions
          .filter(
            (scheduled) =>
              inLedger(scheduled) &&
              (scheduled.account === name || scheduled.vendor === name),
          )
          .delete();
        await db.budgets
          .filter(
            (budget) =>
              inLedger(budget) &&
              isPayeeBudget(budget) &&
              budget.budget_scope_name === name,
          )
          .delete();
      },
    );
  }

  private async requireVendor(vendorId: string): Promise<Vendor> {
    const vendor = await db.vendors.get(vendorId);
    if (!vendor) throw new Error(`Vendor "${vendorId}" was not found`);
    return vendor;
  }

  /**
   * Renames a vendor or account and every record in its ledger that stores
   * the old name. Vendors and accounts share one set of names per ledger, and
   * a transfer stores the other account in its `vendor` field, so both the
   * `vendor` and `account` fields are updated. Callers run this inside a
   * transaction over vendors, transactions, scheduled_transactions and
   * budgets.
   */
  private async renamePayeeRecords(
    vendor: Vendor,
    newName: string,
  ): Promise<void> {
    const oldName = vendor.name;
    if (newName === oldName) return;
    const inLedger = isInLedger(vendor.user_id);

    const clash = await db.vendors
      .where("name")
      .equals(newName)
      .filter((other) => inLedger(other) && other.id !== vendor.id)
      .first();
    if (clash) {
      throw new NameConflictError(
        `A vendor or account named "${newName}" already exists`,
      );
    }

    await db.vendors.update(vendor.id, { name: newName });
    await db.transactions
      .where("vendor")
      .equals(oldName)
      .filter(inLedger)
      .modify({ vendor: newName });
    await db.transactions
      .where("account")
      .equals(oldName)
      .filter(inLedger)
      .modify({ account: newName });
    await db.scheduled_transactions
      .where("vendor")
      .equals(oldName)
      .filter(inLedger)
      .modify({ vendor: newName });
    await db.scheduled_transactions
      .where("account")
      .equals(oldName)
      .filter(inLedger)
      .modify({ account: newName });
    // Vendor and account budgets hold the name twice: `budget_scope_name`
    // for matching and `category_name` for display.
    await db.budgets
      .filter(
        (budget) =>
          inLedger(budget) &&
          isPayeeBudget(budget) &&
          budget.budget_scope_name === oldName,
      )
      .modify((budget) => {
        budget.budget_scope_name = newName;
        if (budget.category_name === oldName) budget.category_name = newName;
      });
  }

  async getAllAccounts(ledgerId: string): Promise<Account[]> {
    return await db.accounts.where("user_id").equals(ledgerId).toArray();
  }

  async updateAccountDetails(
    vendorId: string,
    changes: AccountDetailsChanges,
  ): Promise<void> {
    const newName =
      changes.name === undefined ? undefined : requireName(changes.name);
    await db.transaction(
      "rw",
      [
        db.vendors,
        db.accounts,
        db.transactions,
        db.scheduled_transactions,
        db.budgets,
      ],
      async () => {
        const vendor = await this.requireVendor(vendorId);
        if (!vendor.is_account) {
          throw new Error(`"${vendor.name}" is not an account`);
        }
        if (newName !== undefined) {
          await this.renamePayeeRecords(vendor, newName);
        }
        const { name: _name, ...accountFields } = changes;
        await this.applyAccountFields(
          vendor,
          newName ?? vendor.name,
          accountFields,
        );
      },
    );
  }

  async updateManyAccountDetails(
    ledgerId: string,
    updates: AccountBulkChange[],
  ): Promise<void> {
    await db.transaction(
      "rw",
      [db.vendors, db.accounts, db.transactions, db.scheduled_transactions],
      async () => {
        // Check every id first, so a bad one changes nothing.
        const vendors = [];
        for (const update of updates) {
          const vendor = await this.requireVendor(update.vendorId);
          if (!vendor.is_account || vendor.user_id !== ledgerId) {
            throw new Error(
              `"${vendor.name}" is not an account of this ledger`,
            );
          }
          vendors.push(vendor);
        }
        for (const [index, update] of updates.entries()) {
          const vendor = vendors[index];
          await this.applyAccountFields(vendor, vendor.name, update.changes);
        }
      },
    );
  }

  /**
   * Writes an account's own fields; a new currency is also copied to its
   * transactions and recurring transactions, which store it. Runs inside
   * the caller's transaction.
   */
  private async applyAccountFields(
    vendor: Vendor,
    accountName: string,
    accountFields: Omit<AccountDetailsChanges, "name">,
  ): Promise<void> {
    const inLedger = isInLedger(vendor.user_id);
    if (accountFields.currency !== undefined) {
      await db.transactions
        .where("account")
        .equals(accountName)
        .filter(inLedger)
        .modify({ currency: accountFields.currency });
      await db.scheduled_transactions
        .where("account")
        .equals(accountName)
        .filter(inLedger)
        .modify({ currency: accountFields.currency });
    }
    if (vendor.account_id && Object.keys(accountFields).length > 0) {
      await db.accounts.update(vendor.account_id, accountFields);
    }
  }

  // Categories
  async ensureCategoryExists(
    rawName: string,
    ledgerId: string,
  ): Promise<string | null> {
    if (!rawName) return null;
    const name = rawName.trim();
    const category = await db.categories
      .where("[user_id+name]")
      .equals([ledgerId, name])
      .first();

    if (category) return category.id;

    const newId = uuidv4();
    await db.categories.add({
      id: newId,
      user_id: ledgerId,
      name: name,
      created_at: new Date().toISOString(),
    });
    return newId;
  }

  async ensureSubCategoryExists(
    rawName: string,
    categoryId: string,
    ledgerId: string,
  ): Promise<string | null> {
    if (!rawName || !categoryId) return null;
    const name = rawName.trim();

    const sub = await db.sub_categories
      .where("category_id")
      .equals(categoryId)
      .and((s) => s.name === name)
      .first();

    if (sub) return sub.id;

    const newId = uuidv4();
    await db.sub_categories.add({
      id: newId,
      user_id: ledgerId,
      category_id: categoryId,
      name: name,
      created_at: new Date().toISOString(),
    });
    return newId;
  }

  async getUserCategories(ledgerId: string): Promise<Category[]> {
    return await db.categories.where("user_id").equals(ledgerId).sortBy("name");
  }

  async getSubCategories(ledgerId: string): Promise<SubCategory[]> {
    return await db.sub_categories
      .where("user_id")
      .equals(ledgerId)
      .sortBy("name");
  }

  /** See mergePayees for why recurring transactions and budgets are deleted. */
  async mergeCategories(
    targetName: string,
    sourceNames: string[],
    ledgerId: string,
  ): Promise<void> {
    // Listing the target as a source would otherwise delete it.
    const sources = sourceNames.filter((name) => name !== targetName);
    if (sources.length === 0) return;
    const inLedger = isInLedger(ledgerId);

    await db.transaction(
      "rw",
      [
        db.transactions,
        db.categories,
        db.sub_categories,
        db.scheduled_transactions,
        db.budgets,
      ],
      async () => {
        const target = await db.categories
          .where("[user_id+name]")
          .equals([ledgerId, targetName])
          .first();
        if (!target) {
          throw new Error(`Category "${targetName}" was not found`);
        }
        const sourceIds = (
          await db.categories
            .where("[user_id+name]")
            .anyOf(sources.map((name) => [ledgerId, name]))
            .toArray()
        ).map((category) => category.id);

        // Transactions keep their sub-category name, which the target gets
        // below.
        await db.transactions
          .where("user_id")
          .equals(ledgerId)
          .and((t) => sources.includes(t.category))
          .modify({ category: targetName });

        await db.scheduled_transactions
          .filter(
            (scheduled) =>
              inLedger(scheduled) && sources.includes(scheduled.category),
          )
          .delete();
        // Budgets without a scope predate scopes and are category budgets.
        await db.budgets
          .filter(
            (budget) =>
              inLedger(budget) &&
              (!budget.budget_scope || budget.budget_scope === "category") &&
              (sourceIds.includes(budget.category_id) ||
                sources.includes(budget.category_name)),
          )
          .delete();

        // Move the sub-categories over. One whose name the target already
        // has is folded into the target's: transactions store the name, so
        // nothing else needs changing.
        const targetSubNames = new Set(
          (
            await db.sub_categories
              .where("category_id")
              .equals(target.id)
              .toArray()
          ).map((sub) => sub.name),
        );
        const movingSubs = await db.sub_categories
          .where("category_id")
          .anyOf(sourceIds)
          .toArray();
        for (const sub of movingSubs) {
          if (targetSubNames.has(sub.name)) {
            await db.sub_categories.delete(sub.id);
          } else {
            await db.sub_categories.update(sub.id, { category_id: target.id });
            targetSubNames.add(sub.name);
          }
        }

        await db.categories.bulkDelete(sourceIds);
      },
    );
  }

  async renameCategory(categoryId: string, newName: string): Promise<void> {
    const name = requireName(newName);
    await db.transaction(
      "rw",
      [db.categories, db.transactions, db.scheduled_transactions, db.budgets],
      async () => {
        const category = await db.categories.get(categoryId);
        if (!category) {
          throw new Error(`Category "${categoryId}" was not found`);
        }
        const oldName = category.name;
        if (name === oldName) return;
        const inLedger = isInLedger(category.user_id);

        const clash = await db.categories
          .where("name")
          .equals(name)
          .filter((other) => inLedger(other) && other.id !== categoryId)
          .first();
        if (clash) {
          throw new NameConflictError(
            `A category named "${name}" already exists`,
          );
        }

        await db.categories.update(categoryId, { name });
        await db.transactions
          .where("category")
          .equals(oldName)
          .filter(inLedger)
          .modify({ category: name });
        await db.scheduled_transactions
          .filter(
            (scheduled) =>
              inLedger(scheduled) && scheduled.category === oldName,
          )
          .modify({ category: name });
        await db.budgets
          .filter(
            (budget) => inLedger(budget) && budget.category_id === categoryId,
          )
          .modify({ category_name: name });
      },
    );
  }

  async deleteCategory(id: string): Promise<void> {
    await db.transaction(
      "rw",
      [db.categories, db.sub_categories, db.scheduled_transactions, db.budgets],
      async () => {
        const category = await db.categories.get(id);
        if (!category) return;
        const { name } = category;
        const inLedger = isInLedger(category.user_id);
        const subCategories = await db.sub_categories
          .where("category_id")
          .equals(id)
          .toArray();

        await db.categories.delete(id);
        await db.sub_categories.where("category_id").equals(id).delete();
        // A recurring transaction would recreate the category on its next
        // run. Past transactions keep the name.
        await db.scheduled_transactions
          .filter(
            (scheduled) => inLedger(scheduled) && scheduled.category === name,
          )
          .delete();
        await db.budgets
          .filter(
            (budget) =>
              inLedger(budget) &&
              (budget.category_id === id ||
                (budget.budget_scope === "category" &&
                  budget.budget_scope_name === name)),
          )
          .delete();
        for (const subCategory of subCategories) {
          await this.deleteSubCategoryBudgets(subCategory);
        }
      },
    );
  }

  async renameSubCategory(
    subCategoryId: string,
    newName: string,
  ): Promise<void> {
    const name = requireName(newName);
    await db.transaction(
      "rw",
      [
        db.sub_categories,
        db.categories,
        db.transactions,
        db.scheduled_transactions,
        db.budgets,
      ],
      async () => {
        const subCategory = await db.sub_categories.get(subCategoryId);
        const category =
          subCategory && (await db.categories.get(subCategory.category_id));
        if (!subCategory || !category) {
          throw new Error(`Sub-category "${subCategoryId}" was not found`);
        }
        const oldName = subCategory.name;
        if (name === oldName) return;
        const inLedger = isInLedger(subCategory.user_id);

        const clash = await db.sub_categories
          .where("category_id")
          .equals(category.id)
          .filter((other) => other.name === name && other.id !== subCategoryId)
          .first();
        if (clash) {
          throw new NameConflictError(
            `Category "${category.name}" already has a sub-category named "${name}"`,
          );
        }

        await db.sub_categories.update(subCategoryId, { name });
        const isTagged = (row: Transaction | ScheduledTransaction) =>
          inLedger(row) &&
          row.category === category.name &&
          row.sub_category === oldName;
        await db.transactions
          .where("category")
          .equals(category.name)
          .filter(isTagged)
          .modify({ sub_category: name });
        await db.scheduled_transactions
          .filter(isTagged)
          .modify({ sub_category: name });
        await db.budgets
          .filter(
            (budget) =>
              inLedger(budget) && budget.sub_category_id === subCategoryId,
          )
          .modify({ sub_category_name: name });

        // Sub-category budgets match transactions by sub-category name in
        // any category. They follow the rename only if no other
        // sub-category in the ledger still has the old name.
        if (
          !(await this.isSubCategoryNameInUse(oldName, subCategory.user_id))
        ) {
          await db.budgets
            .filter(
              (budget) =>
                inLedger(budget) &&
                budget.budget_scope === "sub_category" &&
                budget.budget_scope_name === oldName,
            )
            .modify((budget) => {
              budget.budget_scope_name = name;
              if (budget.category_name === oldName) budget.category_name = name;
            });
        }
      },
    );
  }

  async deleteSubCategory(subCategoryId: string): Promise<void> {
    await db.transaction(
      "rw",
      [
        db.sub_categories,
        db.categories,
        db.transactions,
        db.scheduled_transactions,
        db.budgets,
      ],
      async () => {
        const subCategory = await db.sub_categories.get(subCategoryId);
        if (!subCategory) return;
        const category = await db.categories.get(subCategory.category_id);
        const inLedger = isInLedger(subCategory.user_id);

        await db.sub_categories.delete(subCategoryId);
        if (category) {
          // Transactions keep their category and lose only the tag.
          const isTagged = (row: Transaction | ScheduledTransaction) =>
            inLedger(row) &&
            row.category === category.name &&
            row.sub_category === subCategory.name;
          await db.transactions
            .where("category")
            .equals(category.name)
            .filter(isTagged)
            .modify({ sub_category: null });
          await db.scheduled_transactions
            .filter(isTagged)
            .modify({ sub_category: null });
        }
        await this.deleteSubCategoryBudgets(subCategory);
      },
    );
  }

  private async isSubCategoryNameInUse(
    name: string,
    ledgerId: string,
  ): Promise<boolean> {
    const matches = await db.sub_categories
      .where("name")
      .equals(name)
      .filter(isInLedger(ledgerId))
      .count();
    return matches > 0;
  }

  /**
   * Removes budgets for a sub-category that no longer exists: category
   * budgets narrowed to it by id, and sub-category budgets for its name
   * unless another sub-category in the ledger still has that name. Callers
   * run this inside a transaction over sub_categories and budgets.
   */
  private async deleteSubCategoryBudgets(
    subCategory: SubCategory,
  ): Promise<void> {
    const inLedger = isInLedger(subCategory.user_id);
    await db.budgets
      .filter(
        (budget) =>
          inLedger(budget) && budget.sub_category_id === subCategory.id,
      )
      .delete();
    const nameStillUsed = await this.isSubCategoryNameInUse(
      subCategory.name,
      subCategory.user_id,
    );
    if (!nameStillUsed) {
      await db.budgets
        .filter(
          (budget) =>
            inLedger(budget) &&
            budget.budget_scope === "sub_category" &&
            budget.budget_scope_name === subCategory.name,
        )
        .delete();
    }
  }

  // Budgets
  async getBudgetsWithSpending(ledgerId: string): Promise<Budget[]> {
    const budgets = await db.budgets
      .where("user_id")
      .equals(ledgerId)
      .toArray();
    return budgets.map((budget) => ({
      ...budget,
      spent_amount: 0,
    }));
  }

  async addBudget(budget: Omit<Budget, "id" | "spent_amount">): Promise<void> {
    await db.budgets.add({
      ...budget,
      id: uuidv4(),
      spent_amount: 0,
      is_active: budget.is_active ?? true,
      is_goal: budget.is_goal ?? false,
      created_at: budget.created_at || new Date().toISOString(),
    });
  }

  async updateBudget(budget: Budget): Promise<void> {
    await db.budgets.put(budget);
  }

  async deleteBudget(id: string): Promise<void> {
    await db.budgets.delete(id);
  }

  // Maintenance
  async linkTransactionsAsTransfer(
    id1: string,
    id2: string,
    requestedTransferId?: string,
    options?: { keepCategories?: boolean },
  ): Promise<void> {
    const transferId = requestedTransferId ?? uuidv4();
    await db.transaction("rw", [db.transactions, db.categories], async () => {
      const t1 = await db.transactions.get(id1);
      const t2 = await db.transactions.get(id2);

      if (!t1 || !t2) return;

      const ledgerId = t1.user_id || t2.user_id || "local-user";
      await this.ensureCategoryExists("Transfer", ledgerId);

      for (const leg of [t1, t2]) {
        const category = leg.category?.trim();
        const keep =
          options?.keepCategories &&
          category &&
          category.toLowerCase() !== "uncategorized";
        await db.transactions.update(leg.id, {
          transfer_id: transferId,
          ...(!keep && { category: "Transfer" }),
        });
      }
    });
  }

  async unlinkTransactions(transferId: string): Promise<void> {
    await db.transactions
      .where("transfer_id")
      .equals(transferId)
      .modify({ transfer_id: null });
  }

  async clearAllData(options?: { keepSafetyBackups?: boolean }): Promise<void> {
    try {
      // Safety copies live in the same database, so read them before it is deleted.
      const keptCopies = options?.keepSafetyBackups
        ? await db.safety_backups.toArray()
        : [];
      // Full reset can deadlock when large RW transactions contend with live queries.
      // Recreating the IndexedDB database is more reliable than clearing all tables in one transaction.
      db.close();
      await db.delete();
      await db.open();
      if (keptCopies.length > 0) {
        await db.safety_backups.bulkPut(keptCopies);
      }
    } catch (error) {
      console.error("[LocalDataProvider] clearAllData FAILED:", error);
      throw error;
    }
  }

  // Migration Utils
  async exportData(ledgerId?: string): Promise<unknown> {
    const mapToLedgerId = <T extends { user_id?: string }>(items: T[]) =>
      items.map((item) => {
        const { user_id, ...rest } = item;
        return { ...rest, ledger_id: user_id };
      });

    if (ledgerId) {
      return {
        transactions: mapToLedgerId(
          await db.transactions.where("user_id").equals(ledgerId).toArray(),
        ),
        scheduled_transactions: mapToLedgerId(
          await db.scheduled_transactions
            .where("user_id")
            .equals(ledgerId)
            .toArray(),
        ),
        budgets: mapToLedgerId(
          await db.budgets.where("user_id").equals(ledgerId).toArray(),
        ),
        vendors: mapToLedgerId(
          await db.vendors.where("user_id").equals(ledgerId).toArray(),
        ),
        accounts: mapToLedgerId(
          await db.accounts.where("user_id").equals(ledgerId).toArray(),
        ),
        categories: mapToLedgerId(
          await db.categories.where("user_id").equals(ledgerId).toArray(),
        ),
        sub_categories: mapToLedgerId(
          await db.sub_categories.where("user_id").equals(ledgerId).toArray(),
        ),
        version: 2,
        exportedAt: new Date().toISOString(),
      };
    }

    const backupConfigs = await db.backup_configs.toArray();
    const cleanBackupConfigs = backupConfigs.map((config) => {
      // The folder handle cannot be serialised, and the backup password must
      // never leave this device (see utils/backupSecrets.ts).
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { directoryHandle, ...rest } = config;
      return withoutFolderBookmark(withoutBackupPassword(rest));
    });

    let parsedActiveCurrencies = [];
    try {
      const activeCurrencies = localStorage.getItem("active_currencies");
      parsedActiveCurrencies = activeCurrencies
        ? JSON.parse(activeCurrencies)
        : [];
    } catch (e) {
      console.error("Failed to parse active_currencies", e);
    }

    let parsedExchangeRates = {};
    try {
      const rates = localStorage.getItem("currency_exchange_rates");
      parsedExchangeRates = rates ? JSON.parse(rates) : {};
    } catch (e) {
      console.error("Failed to parse currency_exchange_rates", e);
    }

    return {
      transactions: mapToLedgerId(await db.transactions.toArray()),
      scheduled_transactions: mapToLedgerId(
        await db.scheduled_transactions.toArray(),
      ),
      budgets: mapToLedgerId(await db.budgets.toArray()),
      vendors: mapToLedgerId(await db.vendors.toArray()),
      accounts: mapToLedgerId(await db.accounts.toArray()),
      categories: mapToLedgerId(await db.categories.toArray()),
      sub_categories: mapToLedgerId(await db.sub_categories.toArray()),
      ledgers: await db.ledgers.toArray(),
      backup_configs: cleanBackupConfigs,
      active_currencies: parsedActiveCurrencies,
      currency_exchange_rates: parsedExchangeRates,
      ai_providers: (await db.ai_providers.toArray()).map((provider) =>
        withoutAiKeyFields(provider as unknown as Record<string, unknown>),
      ),
      theme: localStorage.getItem("theme") || "system",
      version: 2,
      exportedAt: new Date().toISOString(),
    };
  }

  async addLedgersFromBackup(
    data: unknown,
    options?: Parameters<DataProvider["addLedgersFromBackup"]>[1],
  ): Promise<{ id: string; name: string }[]> {
    const rows = await db.transaction(
      "rw",
      [
        db.ledgers,
        db.transactions,
        db.scheduled_transactions,
        db.budgets,
        db.vendors,
        db.accounts,
        db.categories,
        db.sub_categories,
      ],
      async () => {
        const taken = (await db.ledgers.toArray()).map((l) => l.name);
        const prepared = prepareBackupForAdding(data, taken, () => uuidv4());
        await db.ledgers.bulkAdd(prepared.ledgers);
        await db.transactions.bulkAdd(prepared.transactions);
        await db.scheduled_transactions.bulkAdd(
          prepared.scheduled_transactions,
        );
        await db.budgets.bulkAdd(prepared.budgets);
        await db.vendors.bulkAdd(prepared.vendors);
        await db.accounts.bulkAdd(prepared.accounts);
        await db.categories.bulkAdd(prepared.categories);
        await db.sub_categories.bulkAdd(prepared.sub_categories);
        return prepared;
      },
    );
    addMissingCurrencies(data as Record<string, unknown>);
    if (options?.attachments?.length) {
      const result = await this.restoreAttachments(
        options.attachments,
        rows.transactionIds,
      );
      if (options.report) Object.assign(options.report, result);
    }
    return rows.ledgers.map(({ id, name }) => ({ id, name }));
  }

  async importData(data: unknown, ledgerId?: string): Promise<void> {
    const importData = data as Record<string, unknown>;
    if (!importData || !importData.transactions)
      throw new Error("Invalid data format");

    const mapToUserId = (
      items: Record<string, unknown>[],
      overrideUserId?: string,
    ) =>
      items.map((item) => {
        const typedItem = item as Record<string, unknown>;
        if (overrideUserId) {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { ledger_id, user_id, ...rest } = typedItem;
          return { ...rest, user_id: overrideUserId };
        }
        const { ledger_id, user_id, ...rest } = typedItem;
        const finalId = ledger_id || user_id;
        return { ...rest, user_id: finalId };
      });

    // Changes to stored passwords wait until the transaction has committed:
    // if a later step throws, the rows roll back and the passwords must
    // not have moved.
    let applyPasswordChanges: (() => Promise<void>) | undefined;
    await db.transaction(
      "rw",
      [
        db.transactions,
        db.scheduled_transactions,
        db.budgets,
        db.vendors,
        db.accounts,
        db.categories,
        db.sub_categories,
        db.ledgers,
        db.backup_configs,
        db.ai_providers,
        db.attachments,
        db.attachment_files,
      ],
      async () => {
        if (ledgerId) {
          const transactions = mapToUserId(
            (importData.transactions as Record<string, unknown>[]) || [],
            ledgerId,
          ) as Transaction[];
          const scheduled = mapToUserId(
            (importData.scheduled_transactions as Record<string, unknown>[]) ||
              [],
            ledgerId,
          ) as ScheduledTransaction[];
          const budgets = mapToUserId(
            (importData.budgets as Record<string, unknown>[]) || [],
            ledgerId,
          ) as Budget[];
          const vendors = mapToUserId(
            (importData.vendors as Record<string, unknown>[]) || [],
            ledgerId,
          ) as Vendor[];
          const accounts = mapToUserId(
            (importData.accounts as Record<string, unknown>[]) || [],
            ledgerId,
          ) as Account[];
          const categories = mapToUserId(
            (importData.categories as Record<string, unknown>[]) || [],
            ledgerId,
          ) as Category[];
          const subCategories = mapToUserId(
            (importData.sub_categories as Record<string, unknown>[]) || [],
            ledgerId,
          ) as SubCategory[];

          // Not clearTransactions: attachments of transactions that come
          // back with the same id are kept (see removeOrphanAttachments).
          await db.transactions.where("user_id").equals(ledgerId).delete();
          await this.clearScheduledTransactions(ledgerId);
          await this.clearBudgets(ledgerId);

          await db.vendors.where("user_id").equals(ledgerId).delete();
          await db.accounts.where("user_id").equals(ledgerId).delete();
          await db.categories.where("user_id").equals(ledgerId).delete();
          await db.sub_categories.where("user_id").equals(ledgerId).delete();

          await db.transactions.bulkPut(transactions);
          await db.scheduled_transactions.bulkPut(scheduled);
          await db.budgets.bulkPut(budgets);
          await db.vendors.bulkPut(vendors);
          await db.accounts.bulkPut(accounts);
          await db.categories.bulkPut(categories);
          await db.sub_categories.bulkPut(subCategories);
          await this.removeOrphanAttachments(ledgerId);
        } else {
          // Secrets are never taken from a file: keep this device's backup
          // passwords, and forget the API key of any provider whose address
          // the file changes (see utils/backupSecrets.ts).
          const existingConfigs = (await db.backup_configs.toArray()).map(
            withStoredBackupPassword,
          );
          const existingProviders = await db.ai_providers.toArray();
          const incomingProviders = (
            (importData.ai_providers as Record<string, unknown>[]) || []
          ).map((provider) => withoutAiKeyFields(provider));
          providersWithChangedAddress(
            incomingProviders as Partial<AIProvider>[],
            existingProviders,
          ).forEach((id) => removeAiApiKeyFromStorage(id));

          await db.transactions.clear();
          await db.scheduled_transactions.clear();
          await db.budgets.clear();
          await db.vendors.clear();
          await db.accounts.clear();
          await db.categories.clear();
          await db.sub_categories.clear();
          await db.ledgers.clear();
          await db.backup_configs.clear();
          await db.ai_providers.clear();

          if (importData.ledgers)
            await db.ledgers.bulkAdd(importData.ledgers as Ledger[]);
          const restoredConfigs = importData.backup_configs
            ? backupConfigsForRestore(
                importData.backup_configs as Partial<BackupConfig>[],
                existingConfigs,
              )
            : [];
          if (importData.backup_configs)
            await db.backup_configs.bulkAdd(
              restoredConfigs.map(
                (config) =>
                  withoutBackupPasswordIfSecure(config) as BackupConfig,
              ),
            );
          // Schedules the file does not have lose their password too.
          applyPasswordChanges = async () => {
            const kept = new Set(restoredConfigs.map((config) => config.id));
            existingConfigs
              .filter((config) => !kept.has(config.id))
              .forEach((config) => forgetBackupPassword(config.id));
            for (const config of restoredConfigs)
              await storeBackupPasswordVerified(config, config.id);
          };
          if (importData.ai_providers)
            await db.ai_providers.bulkAdd(
              incomingProviders as unknown as AIProvider[],
            );

          if (importData.transactions)
            await db.transactions.bulkAdd(
              mapToUserId(
                importData.transactions as Record<string, unknown>[],
              ) as Transaction[],
            );
          if (importData.scheduled_transactions)
            await db.scheduled_transactions.bulkAdd(
              mapToUserId(
                importData.scheduled_transactions as Record<string, unknown>[],
              ) as ScheduledTransaction[],
            );
          if (importData.budgets)
            await db.budgets.bulkAdd(
              mapToUserId(
                importData.budgets as Record<string, unknown>[],
              ) as Budget[],
            );
          if (importData.vendors)
            await db.vendors.bulkAdd(
              mapToUserId(
                importData.vendors as Record<string, unknown>[],
              ) as Vendor[],
            );
          if (importData.accounts)
            await db.accounts.bulkAdd(
              mapToUserId(
                importData.accounts as Record<string, unknown>[],
              ) as Account[],
            );
          if (importData.categories)
            await db.categories.bulkAdd(
              mapToUserId(
                importData.categories as Record<string, unknown>[],
              ) as Category[],
            );
          if (importData.sub_categories)
            await db.sub_categories.bulkAdd(
              mapToUserId(
                importData.sub_categories as Record<string, unknown>[],
              ) as SubCategory[],
            );

          await this.removeOrphanAttachments();

          if (
            importData.active_currencies &&
            Array.isArray(importData.active_currencies)
          ) {
            try {
              localStorage.setItem(
                "active_currencies",
                JSON.stringify(importData.active_currencies),
              );
            } catch (e) {
              console.error("Failed to import active currencies", e);
            }
          }
          if (importData.currency_exchange_rates) {
            try {
              const existingRates = JSON.parse(
                localStorage.getItem("currency_exchange_rates") || "{}",
              );
              const newRates = {
                ...existingRates,
                ...(importData.currency_exchange_rates as Record<
                  string,
                  number
                >),
              };
              localStorage.setItem(
                "currency_exchange_rates",
                JSON.stringify(newRates),
              );
            } catch (e) {
              console.error("Failed to import exchange rates", e);
            }
          }
          if (importData.theme && typeof importData.theme === "string") {
            try {
              localStorage.setItem("theme", importData.theme);
            } catch (e) {
              console.error("Failed to import theme preference", e);
            }
          }
        }
      },
    );
    await applyPasswordChanges?.();
  }

  // AI Provider Management
  async getAIProviders() {
    return db.ai_providers.toArray();
  }

  async addAIProvider(provider: Omit<AIProvider, "id">) {
    const id = crypto.randomUUID();
    const newProvider = { ...provider, id };
    await db.ai_providers.add(newProvider);
    return newProvider;
  }

  async updateAIProvider(provider: AIProvider) {
    await db.ai_providers.put(provider);
  }

  async deleteAIProvider(id: string) {
    await db.ai_providers.delete(id);
  }

  async setDefaultAIProvider(id: string) {
    await db.transaction("rw", db.ai_providers, async () => {
      const providers = await db.ai_providers.toArray();
      for (const p of providers) {
        await db.ai_providers.put({ ...p, isDefault: p.id === id });
      }
    });
  }

  // Scheduled backups
  /**
   * Moves passwords that older versions kept in the database row into
   * SecureSecrets, once per session. Order per schedule: copy, read it back,
   * and only then remove it from the row, so a crash at any point leaves the
   * password in at least one place.
   */
  private migrateBackupPasswords?: Promise<void>;
  private ensureBackupPasswordsMoved(): Promise<void> {
    if (!secretsAreSecure()) return Promise.resolve();
    this.migrateBackupPasswords ??= (async () => {
      await secretsReady();
      // Locked or still loading: an empty read means "not known", so wait
      // for a later read rather than moving anything now.
      if (!secretsAvailable()) {
        this.migrateBackupPasswords = undefined;
        return;
      }
      const rows = await db.backup_configs.toArray();
      for (const row of rows) {
        if (!row.passwordHash) continue;
        const stored = await setSecretVerified(
          backupPasswordSecret(row.id),
          row.passwordHash,
        );
        // Only a password proven to be in the real store leaves the row.
        if (stored) {
          await db.backup_configs.update(row.id, { passwordHash: undefined });
        }
      }
    })().catch((error) => {
      // Try again on the next read; the rows still hold their passwords.
      this.migrateBackupPasswords = undefined;
      console.error("Moving backup passwords failed", error);
    });
    return this.migrateBackupPasswords;
  }

  async getBackupConfigs(): Promise<BackupConfig[]> {
    await this.ensureBackupPasswordsMoved();
    return (await db.backup_configs.toArray()).map(withStoredBackupPassword);
  }

  async getDueBackupConfigs(nowIso: string): Promise<BackupConfig[]> {
    await this.ensureBackupPasswordsMoved();
    // ISO 8601 strings in UTC sort chronologically, so a string range query
    // on the indexed `nextBackup` field finds every schedule that is due.
    return (
      await db.backup_configs.where("nextBackup").belowOrEqual(nowIso).toArray()
    ).map(withStoredBackupPassword);
  }

  async getBackupConfig(id: string): Promise<BackupConfig | undefined> {
    await this.ensureBackupPasswordsMoved();
    const row = await db.backup_configs.get(id);
    return row ? withStoredBackupPassword(row) : undefined;
  }

  async addBackupConfig(config: BackupConfig): Promise<void> {
    // Password first, row second: a crash in between leaves a password with
    // no schedule (harmless), never a schedule whose password was lost.
    await db.backup_configs.add(
      (await storeBackupPasswordVerified(config, config.id)) as BackupConfig,
    );
  }

  async updateBackupConfig(
    id: string,
    changes: Partial<Omit<BackupConfig, "id">>,
  ): Promise<void> {
    await db.backup_configs.update(
      id,
      await storeBackupPasswordVerified(changes, id),
    );
  }

  async deleteBackupConfig(id: string): Promise<void> {
    await db.backup_configs.delete(id);
    forgetBackupPassword(id);
  }

  // Change history
  async saveChangeRun(
    run: Omit<ChangeRun, "id" | "created_at">,
  ): Promise<ChangeRun> {
    return db.transaction("rw", db.change_runs, async () => {
      const runs = await this.listChangeRuns(run.ledger_id);
      // Later than every stored run, so runs saved within a millisecond keep
      // their order.
      const latest = runs[0] ? Date.parse(runs[0].created_at) + 1 : 0;
      const saved: ChangeRun = {
        ...run,
        id: uuidv4(),
        created_at: new Date(Math.max(Date.now(), latest)).toISOString(),
      };
      await db.change_runs.add(saved);
      let rows = saved.rows.length;
      let kept = 1;
      const surplus: string[] = [];
      for (const older of runs) {
        rows += older.rows.length;
        kept += 1;
        if (kept > CHANGE_RUN_LIMIT || rows > CHANGE_ROW_LIMIT) {
          surplus.push(older.id);
        }
      }
      if (surplus.length > 0) await db.change_runs.bulkDelete(surplus);
      return saved;
    });
  }

  async listChangeRuns(ledgerId: string): Promise<ChangeRun[]> {
    const runs = await db.change_runs
      .where("ledger_id")
      .equals(ledgerId)
      .toArray();
    return runs.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async getChangeRun(id: string): Promise<ChangeRun | undefined> {
    return db.change_runs.get(id);
  }

  async updateChangeRun(run: ChangeRun): Promise<void> {
    await db.change_runs.put(run);
  }

  async clearChangeRuns(ledgerId?: string): Promise<void> {
    if (ledgerId) {
      await db.change_runs.where("ledger_id").equals(ledgerId).delete();
    } else {
      await db.change_runs.clear();
    }
  }

  async saveSafetyBackup(
    input: Omit<SafetyBackup, "id" | "created_at">,
    options?: { protectId?: string },
  ): Promise<SafetyBackupSummary> {
    const row: SafetyBackup = {
      ...input,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    await db.transaction("rw", db.safety_backups, async () => {
      await db.safety_backups.add(row);
      // Keep the newest copies; the protected one (being restored) is never deleted.
      const keys = (await db.safety_backups
        .orderBy("created_at")
        .reverse()
        .primaryKeys()) as string[];
      // The protected copy takes one of the slots, so the total stays at the limit.
      const protectedId = keys.includes(options?.protectId ?? "")
        ? options?.protectId
        : undefined;
      const others = keys.filter((key) => key !== protectedId);
      const surplus = others.slice(
        protectedId ? SAFETY_BACKUP_LIMIT - 1 : SAFETY_BACKUP_LIMIT,
      );
      if (surplus.length > 0) await db.safety_backups.bulkDelete(surplus);
    });
    const { payload: _payload, ...summary } = row;
    void _payload;
    return summary;
  }

  async listSafetyBackups(): Promise<SafetyBackupSummary[]> {
    const rows = await db.safety_backups
      .orderBy("created_at")
      .reverse()
      .toArray();
    return rows.map(({ payload: _payload, ...summary }) => {
      void _payload;
      return summary;
    });
  }

  async getSafetyBackup(id: string): Promise<SafetyBackup | undefined> {
    return db.safety_backups.get(id);
  }

  async deleteSafetyBackups(ids: string[]): Promise<number> {
    return db.transaction("rw", db.safety_backups, async () => {
      const existing = await db.safety_backups.bulkGet(ids);
      const found = existing.filter((row): row is SafetyBackup => !!row);
      await db.safety_backups.bulkDelete(found.map((row) => row.id));
      return found.length;
    });
  }
}
