import type { ChangeRun } from "./changeHistory";
/** The names a not-yet-imported transaction will use. */
export type IncomingTransaction = Pick<
  Transaction,
  "account" | "vendor" | "category" | "sub_category"
>;

/** What a tidy-up removed (or would remove, on a dry run). */
export interface TidyUpResult {
  vendors: string[];
  categories: string[];
  sub_categories: string[];
  schedules_ended: number;
  budgets_removed: number;
}

export interface Transaction {
  id: string;
  user_id: string;
  date: string;
  amount: number;
  currency: string;
  account: string;
  vendor: string;
  category: string;
  sub_category?: string | null;
  remarks?: string | null;
  is_scheduled_origin?: boolean;
  transfer_id?: string | null;
  recurrence_id?: string | null;
  recurrence_frequency?: string | null;
  recurrence_end_date?: string | null;
  is_projected?: boolean;
  created_at: string;
}

/** MIME types an attachment is stored as after conversion. */
export type AttachmentMimeType =
  "image/webp" | "image/jpeg" | "application/pdf";

/**
 * A bill attached to a transaction (spec 036). The file is a copy kept on the
 * device, never a link. `id` is its own UUID and `sha256` hashes the file as
 * picked (before conversion), so the same bill added twice can be recognised
 * while two different bills with the same date, payee and amount never clash.
 */
export interface Attachment {
  id: string;
  transaction_id: string;
  ledger_id: string;
  file_name: string;
  mime_type: AttachmentMimeType;
  size_bytes: number;
  original_size_bytes: number;
  sha256: string;
  /** Stored as raw bytes: Blobs do not survive IndexedDB on every platform. */
  data: ArrayBuffer;
  created_at: string;
}

/** An attachment without its file data, for lists and summaries. */
export type AttachmentInfo = Omit<Attachment, "data">;

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  category_name: string;
  sub_category_id?: string | null;
  sub_category_name?: string | null;
  target_amount: number;
  spent_amount: number;
  currency: string;
  start_date: string;
  end_date: string | null;
  frequency: "Monthly" | "Quarterly" | "Yearly" | "One-time";
  is_active?: boolean;
  created_at?: string;
  account_scope?: "ALL" | "GROUP";
  account_scope_values?: string[] | null;
  is_goal?: boolean;
  target_date?: string | null;
  monthly_contribution?: number | null;
  goal_context?: string | null;
  budget_scope?: "category" | "account" | "vendor" | "sub_category";
  budget_scope_name?: string | null;
}

export interface Vendor {
  id: string;
  user_id?: string; // Ledger ID
  name: string;
  is_account: boolean;
  account_id?: string | null;
}

export type AccountType =
  "Checking" | "Savings" | "Credit Card" | "Investment" | "Other";

export interface Account {
  id: string;
  user_id?: string; // Ledger ID
  currency: string;
  starting_balance: number;
  remarks: string;
  created_at: string;
  type: AccountType;
  credit_limit?: number;
  /** Left off the Accounts page unless asked for; counted everywhere else. */
  hidden?: boolean;
  /** No longer in use: not offered for new entries, optional in reports. */
  closed?: boolean;
  /** Warn when the balance will go below this; see `accountLimit`. */
  min_balance?: number;
  /** Place within its type, as the person arranged it. */
  sort_order?: number;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface SubCategory {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  created_at: string;
}

export interface ScheduledTransaction {
  id: string;
  user_id: string;
  account: string; // account name
  vendor: string; // vendor/payee name
  category: string;
  sub_category?: string | null;
  amount: number;
  currency: string;
  date: string; // Next scheduled date
  frequency: string; // 'Daily' | 'Weekly' ... OR '1d', '2w', '3m', '1y'
  end_date?: string | null;

  remarks?: string | null;
  created_at: string;
  last_processed?: string | null;
  /**
   * The day of a repeat in months or years: "31" (the last day of a shorter
   * month) or "last-weekday"; see `repeatRule.ts`. Without it, `date`'s day.
   */
  repeat_on?: string | null;
  /** Moves a day that falls on a weekend to the Friday before or Monday after. */
  weekend_rule?: "before" | "after" | null;
  ignored_dates?: string[]; // Array of ISO date strings to skip
  /** Days that passed without the app open; the person is asked about them. */
  missed_dates?: string[];
  transfer_id?: string | null;
  /**
   * True for a schedule whose payee shares an account's name but is a normal
   * payment, not a transfer between accounts ("Transfer between my accounts"
   * is off). Without it, a payee named like an account makes a transfer.
   */
  single_sided?: boolean;
}

export interface Ledger {
  id: string;
  name: string;
  short_name?: string;
  icon?: string;
  currency: string;
  created_at: string;
  last_accessed: string;
}

export interface BackupConfig {
  id: string;
  frequency: number; // in milliseconds
  isActive: boolean;
  nextBackup: string; // ISO string
  lastBackup?: string; // ISO string
  directoryHandle?: unknown;
  path?: string; // Electron: Full file path
  encrypted?: boolean;
  passwordHash?: string;
}

/** How many automatic safety copies are kept; older ones are pruned. */
export const SAFETY_BACKUP_LIMIT = 5;

export type SafetyBackupReason =
  | "ai_categorize"
  | "csv_import"
  | "sync"
  | "demo_data"
  | "restore_file"
  | "restore_safety_copy"
  | "reset"
  | "delete_all";

export interface SafetyBackupSummary {
  id: string;
  reason: SafetyBackupReason;
  entity?: string; // CSV imports: "transactions" | "payees" | "accounts" | "categories" | ...
  created_at: string; // ISO
  ledger_count: number;
}

export interface SafetyBackup extends SafetyBackupSummary {
  payload: string; // JSON.stringify(generateBackupData(...))
}

export interface AIProvider {
  id: string;
  name: string;
  type: "OPENAI" | "GEMINI" | "ANTHROPIC" | "MISTRAL" | "PERPLEXITY" | "CUSTOM";
  baseUrl: string;
  model?: string;
  description?: string;
  isDefault?: boolean;
}

/**
 * Thrown when a name is already taken: two ledgers, or within a ledger two
 * vendors/accounts, two categories, or two sub-categories of one category.
 * The Local API reports it as 409 Conflict.
 */
export class NameConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NameConflictError";
  }
}

/** Account fields that `updateAccountDetails` can change. */
export interface AccountDetailsChanges {
  name?: string;
  currency?: string;
  starting_balance?: number;
  type?: AccountType;
  remarks?: string;
  credit_limit?: number;
  hidden?: boolean;
  closed?: boolean;
  min_balance?: number;
  sort_order?: number;
}

/** One account's changes in `updateManyAccountDetails`: no renames. */
export interface AccountBulkChange {
  /** The account's vendor id (the id the Accounts page and the API use). */
  vendorId: string;
  changes: Omit<AccountDetailsChanges, "name">;
}

/*
 * Renames and deletes
 *
 * Transactions, recurring transactions and budgets store vendor, account,
 * category and sub-category *names*, not ids. So renaming or deleting one of
 * those entities must update every record in its ledger that holds the name,
 * and must never touch another ledger, where the same name can belong to a
 * different entity. The rename and delete methods below do this in one
 * database transaction each, so a failure leaves nothing half-changed.
 */
export interface DataProvider {
  // Ledgers
  getLedgers(): Promise<Ledger[]>;
  /**
   * Ledger names are unique, ignoring case and surrounding spaces. Adding or
   * renaming to a taken name throws NameConflictError.
   */
  addLedger(
    ledger: Omit<Ledger, "id" | "created_at" | "last_accessed">,
  ): Promise<Ledger>;
  updateLedger(ledger: Ledger): Promise<void>;
  deleteLedger(id: string): Promise<void>;

  // Transactions
  getTransactions(ledgerId: string): Promise<Transaction[]>;
  getTransactionById(id: string): Promise<Transaction | undefined>;
  /** Both legs of a transfer, from any ledger. Callers filter by ledger. */
  getTransactionsByTransferId(transferId: string): Promise<Transaction[]>;
  addTransaction(
    transaction: Omit<Transaction, "id" | "created_at">,
  ): Promise<Transaction>;
  addMultipleTransactions(
    transactions: Omit<Transaction, "id" | "created_at">[],
  ): Promise<Transaction[]>;
  updateTransaction(transaction: Transaction): Promise<void>;
  deleteTransaction(id: string): Promise<void>;
  deleteMultipleTransactions(ids: string[]): Promise<void>;
  deleteTransactionByTransferId(transferId: string): Promise<void>;
  clearTransactions(ledgerId: string): Promise<void>;
  /** Swaps a ledger's transactions in one step: all of it happens or none. */
  replaceTransactions(
    ledgerId: string,
    transactions: Omit<Transaction, "id" | "created_at">[],
  ): Promise<void>;
  clearBudgets(ledgerId: string): Promise<void>;
  clearScheduledTransactions(ledgerId: string): Promise<void>;

  // Attachments (spec 036). One per transaction. Deleting a transaction or a
  // ledger deletes its attachments; duplicating a transaction does not copy it.
  /** Adds the transaction's attachment, replacing any it already has. */
  saveAttachment(
    attachment: Omit<Attachment, "id" | "created_at" | "ledger_id">,
  ): Promise<AttachmentInfo>;
  getAttachment(transactionId: string): Promise<Attachment | undefined>;
  /** Which of these transactions have an attachment. No file data is read. */
  listAttachmentTransactionIds(transactionIds: string[]): Promise<string[]>;
  /** Attachments in the ledger with this file hash (the same bill twice). */
  findAttachmentsByHash(
    ledgerId: string,
    sha256: string,
  ): Promise<AttachmentInfo[]>;
  deleteAttachment(transactionId: string): Promise<void>;
  /** Details of every attachment (no bytes), for the sync file's list. */
  listAttachmentInfos(): Promise<AttachmentInfo[]>;
  /** Details of attachments whose bytes have not arrived yet (sync). */
  listAttachmentsWithoutFile(): Promise<AttachmentInfo[]>;
  /** The bytes of one attachment, or undefined when they are not here. */
  getAttachmentFile(id: string): Promise<ArrayBuffer | undefined>;
  /** Stores the bytes for an attachment whose details are already here. */
  putAttachmentFile(id: string, data: ArrayBuffer): Promise<boolean>;
  /**
   * Makes the attachment list match the sync file's (spec 036): removes
   * attachments it no longer lists and adds the details of new ones (their
   * bytes follow separately). Entries whose transaction is not here are left
   * out.
   */
  syncAttachmentRows(infos: AttachmentInfo[]): Promise<void>;
  /** Every attachment with its bytes, for a backup (one ledger or all). */
  exportAttachments(
    ledgerId?: string,
  ): Promise<{ info: AttachmentInfo; data: ArrayBuffer }[]>;
  /**
   * Puts back bills from a backup. A bill whose transaction is not there
   * (after `transactionIdMap`, when the ledgers were added with new ids) is
   * skipped and counted. Never touches other transactions' bills.
   */
  restoreAttachments(
    items: { info: AttachmentInfo; data: ArrayBuffer }[],
    transactionIdMap?: Record<string, string>,
  ): Promise<{ restored: number; not_found: number }>;
  /** Count and total size of the ledger's attachments. */
  getAttachmentStorage(
    ledgerId: string,
  ): Promise<{ count: number; size_bytes: number }>;

  /**
   * Removes payees, categories and sub-categories that have no transactions in
   * the ledger. Recurring transactions that used one are kept but ended, and
   * budgets for one are deleted. Accounts are never removed.
   */
  removeUnusedEntities(
    ledgerId: string,
    options?: {
      dryRun?: boolean;
      now?: Date;
      /**
       * Preview only (needs dryRun): judge the ledger as it will be after
       * these rows are imported.
       */
      incoming?: { replace: boolean; transactions: IncomingTransaction[] };
    },
  ): Promise<TidyUpResult>;

  /**
   * Runs several of these calls as one step: when one fails, none of their
   * changes are kept. `work` may only wait for calls to this provider.
   */
  allOrNothing<T>(work: () => Promise<T>): Promise<T>;

  // Scheduled Transactions
  getScheduledTransactions(ledgerId: string): Promise<ScheduledTransaction[]>;
  getScheduledTransactionById(
    id: string,
  ): Promise<ScheduledTransaction | undefined>;
  addScheduledTransaction(
    transaction: Omit<ScheduledTransaction, "id" | "created_at">,
  ): Promise<ScheduledTransaction>;
  updateScheduledTransaction(transaction: ScheduledTransaction): Promise<void>;
  deleteScheduledTransaction(id: string): Promise<void>;
  deleteMultipleScheduledTransactions(ids: string[]): Promise<void>;

  // Payees/Vendors/Accounts
  /**
   * Saves entries that repeat (one row, or both legs of a transfer) together
   * with the schedules for their later occurrences, linked, all or nothing.
   */
  addRepeatingTransactions(
    rows: Omit<Transaction, "id" | "created_at">[],
    now?: Date,
  ): Promise<Transaction[]>;
  /** Starts a schedule for saved rows that have none, and links them. */
  startRepeating(ids: string[], now?: Date): Promise<void>;
  ensurePayeeExists(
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
  ): Promise<string | null>;
  checkIfPayeeIsAccount(name: string, ledgerId: string): Promise<boolean>;
  getAccountCurrency(accountName: string, ledgerId: string): Promise<string>;
  getAllVendors(ledgerId: string): Promise<Vendor[]>;
  getVendorByName(name: string, ledgerId: string): Promise<Vendor | undefined>;
  /**
   * Moves the sources' transactions to the target, then deletes the sources
   * with their recurring transactions and budgets. Throws if the target does
   * not exist in the ledger.
   */
  mergePayees(
    targetName: string,
    sourceNames: string[],
    ledgerId: string,
  ): Promise<void>;
  /**
   * Renames a vendor or account (vendors and accounts share one set of names
   * per ledger) in its transactions, recurring transactions and budgets.
   * Throws NameConflictError if the name is taken in the ledger.
   */
  renamePayee(vendorId: string, newName: string): Promise<void>;
  /**
   * Deletes a vendor or account, plus the recurring transactions and the
   * vendor/account budgets that use its name in the same ledger. Past
   * transactions keep the name.
   */
  deletePayee(id: string): Promise<void>;
  getAllAccounts(ledgerId: string): Promise<Account[]>;
  /**
   * Updates an account, identified by its vendor id (the vendor row holds the
   * name). A new name is applied as in `renamePayee`; a currency is copied to
   * the account's transactions and recurring transactions. Fields not given
   * stay unchanged.
   */
  updateAccountDetails(
    vendorId: string,
    changes: AccountDetailsChanges,
  ): Promise<void>;
  /**
   * Changes several accounts of one ledger at once (Accounts > Edit
   * selected), with the same effects as `updateAccountDetails`: a new
   * currency is copied to each account's transactions and recurring
   * transactions. All or nothing: an id that is not an account of the
   * ledger throws and changes nothing.
   */
  updateManyAccountDetails(
    ledgerId: string,
    updates: AccountBulkChange[],
  ): Promise<void>;

  // Categories
  ensureCategoryExists(name: string, ledgerId: string): Promise<string | null>;
  ensureSubCategoryExists(
    name: string,
    categoryId: string,
    ledgerId: string,
  ): Promise<string | null>;
  getUserCategories(ledgerId: string): Promise<Category[]>;
  getSubCategories(ledgerId: string): Promise<SubCategory[]>;
  /**
   * Moves the sources' transactions and sub-categories to the target, then
   * deletes the sources with their recurring transactions and budgets.
   * Throws if the target does not exist in the ledger.
   */
  mergeCategories(
    targetName: string,
    sourceNames: string[],
    ledgerId: string,
  ): Promise<void>;
  /** Throws NameConflictError if the ledger already has the name. */
  renameCategory(categoryId: string, newName: string): Promise<void>;
  /**
   * Deletes a category with its sub-categories, plus the recurring
   * transactions and budgets that use it in the same ledger. Past
   * transactions keep the name.
   */
  deleteCategory(id: string): Promise<void>;
  /** Throws NameConflictError if the parent category already has the name. */
  renameSubCategory(subCategoryId: string, newName: string): Promise<void>;
  /**
   * Deletes a sub-category, clears it from transactions and recurring
   * transactions in the ledger, and removes the budgets scoped to it.
   */
  deleteSubCategory(subCategoryId: string): Promise<void>;

  // Budgets
  getBudgetsWithSpending(ledgerId: string): Promise<Budget[]>;
  addBudget(budget: Omit<Budget, "id" | "spent_amount">): Promise<void>;
  updateBudget(budget: Budget): Promise<void>;
  deleteBudget(id: string): Promise<void>;

  // Maintenance
  linkTransactionsAsTransfer(
    id1: string,
    id2: string,
    transferId?: string,
    /** Keep each leg's own category; blank ones still become "Transfer". */
    options?: { keepCategories?: boolean },
  ): Promise<void>;
  unlinkTransactions(transferId: string): Promise<void>;
  clearAllData(options?: { keepSafetyBackups?: boolean }): Promise<void>;
  /** Stores a copy and prunes to SAFETY_BACKUP_LIMIT, never deleting `protectId`. */
  saveSafetyBackup(
    input: Omit<SafetyBackup, "id" | "created_at">,
    options?: { protectId?: string },
  ): Promise<SafetyBackupSummary>;
  /** Newest first, without payloads. */
  listSafetyBackups(): Promise<SafetyBackupSummary[]>;
  getSafetyBackup(id: string): Promise<SafetyBackup | undefined>;
  /** Returns how many copies were deleted. */
  deleteSafetyBackups(ids: string[]): Promise<number>;
  // Change history of bulk actions (see types/changeHistory.ts)
  /** Stores a run and prunes the ledger's history to its limits. */
  saveChangeRun(run: Omit<ChangeRun, "id" | "created_at">): Promise<ChangeRun>;
  /** Newest first. */
  listChangeRuns(ledgerId: string): Promise<ChangeRun[]>;
  getChangeRun(id: string): Promise<ChangeRun | undefined>;
  updateChangeRun(run: ChangeRun): Promise<void>;
  /** One ledger's history, or all of it. */
  clearChangeRuns(ledgerId?: string): Promise<void>;
  exportData(ledgerId?: string): Promise<unknown>;
  importData(data: unknown, ledgerId?: string): Promise<void>;
  /**
   * Adds a backup's ledgers beside the existing ones, renaming any whose name
   * is taken. Nothing existing is changed and app settings are not imported.
   */
  addLedgersFromBackup(
    data: unknown,
    options?: {
      /** Bills from a zip backup; they follow their transactions' new ids. */
      attachments?: { info: AttachmentInfo; data: ArrayBuffer }[];
      /** Filled with how many bills were put back or not found. */
      report?: { restored: number; not_found: number };
    },
  ): Promise<{ id: string; name: string }[]>;

  // AI Providers
  getAIProviders(): Promise<AIProvider[]>;
  addAIProvider(provider: Omit<AIProvider, "id">): Promise<AIProvider>;
  updateAIProvider(provider: AIProvider): Promise<void>;
  deleteAIProvider(id: string): Promise<void>;
  setDefaultAIProvider(id: string): Promise<void>;

  // Scheduled backups
  getBackupConfigs(): Promise<BackupConfig[]>;
  /** Schedules whose `nextBackup` is at or before `nowIso` (an ISO string). */
  getDueBackupConfigs(nowIso: string): Promise<BackupConfig[]>;
  getBackupConfig(id: string): Promise<BackupConfig | undefined>;
  addBackupConfig(config: BackupConfig): Promise<void>;
  updateBackupConfig(
    id: string,
    changes: Partial<Omit<BackupConfig, "id">>,
  ): Promise<void>;
  deleteBackupConfig(id: string): Promise<void>;
}
