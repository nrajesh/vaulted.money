import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/dexieDB";
import {
  localStorageBackend,
  setSecretsBackend,
  type SecretsBackend,
} from "@/lib/secureSecrets";
import {
  NameConflictError,
  type BackupConfig,
  type Budget,
  type DataProvider,
  type Transaction,
} from "@/types/dataProvider";
import { LocalDataProvider } from "./LocalDataProvider";
import { generateBackupData, importBackup } from "@/utils/backupUtils";
import { restoreSafetyBackup } from "@/utils/safetyBackup";
import { hasScheduleEnded } from "@/utils/scheduleUtils";
import {
  readAiApiKeyFromStorage,
  writeAiApiKeyToStorage,
} from "@/constants/aiApiKeyStorage";
import {
  clearAiConsent,
  hasAiConsent,
  requestAiConsent,
} from "@/utils/aiConsent";
import { categorizeVendorsBulk } from "@/hooks/useAutoCategorize";

/** Grants AI permission the way the dialog's "Send" button does. */
const ensureAiConsentGranted = async (
  aiProvider: Parameters<typeof requestAiConsent>[0],
) => {
  const answer = requestAiConsent(aiProvider);
  const { getPendingAiConsent } = await import("@/utils/aiConsent");
  getPendingAiConsent()?.answer(true);
  await answer;
};

/*
 * Behaviour that production code relies on from a DataProvider.
 *
 * These tests only call the DataProvider interface and never inspect Dexie
 * directly, so they can run against another storage backend by swapping
 * `createProvider` and `resetStorage`. Dexie is used here only to empty the
 * database between tests.
 */
const createProvider = (): DataProvider => new LocalDataProvider();

const resetStorage = async () => {
  await db.open();
  await db.transaction("rw", db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
  });
};

const LEDGER = "ledger-1";

const newTransaction = (
  overrides: Partial<Omit<Transaction, "id" | "created_at">> = {},
): Omit<Transaction, "id" | "created_at"> => ({
  user_id: LEDGER,
  date: "2026-01-15",
  amount: -10,
  currency: "EUR",
  account: "Checking",
  vendor: "Bakery",
  category: "Food",
  ...overrides,
});

const OTHER_LEDGER = "ledger-2";

/**
 * Seeds a ledger with one of every record that stores a name: a transaction
 * and a recurring transaction for Checking / Bakery / Food / Bread, and a
 * budget for each scope. Budgets follow the app's storage convention: only
 * category budgets carry a category id, while vendor, account and
 * sub-category budgets keep the name in `budget_scope_name` and
 * `category_name`. Seeding two ledgers gives them identical names, so tests
 * can check that a change in one leaves the other untouched.
 */
const seedLedger = async (provider: DataProvider, ledgerId: string) => {
  const transaction = await provider.addTransaction(
    newTransaction({ user_id: ledgerId, sub_category: "Bread" }),
  );
  const scheduled = await provider.addScheduledTransaction({
    user_id: ledgerId,
    date: "2026-02-01",
    amount: -10,
    currency: "EUR",
    account: "Checking",
    vendor: "Bakery",
    category: "Food",
    sub_category: "Bread",
    frequency: "Monthly",
  });
  const vendor = (await provider.getVendorByName("Bakery", ledgerId))!;
  const account = (await provider.getVendorByName("Checking", ledgerId))!;
  const [category] = await provider.getUserCategories(ledgerId);
  const [subCategory] = await provider.getSubCategories(ledgerId);

  const addBudget = (fields: Partial<Omit<Budget, "id" | "spent_amount">>) =>
    provider.addBudget({
      user_id: ledgerId,
      category_id: "",
      category_name: "",
      target_amount: 100,
      currency: "EUR",
      start_date: "2026-01-01T00:00:00.000Z",
      end_date: null,
      frequency: "Monthly",
      ...fields,
    });
  await addBudget({
    budget_scope: "category",
    category_id: category.id,
    category_name: "Food",
  });
  await addBudget({
    budget_scope: "category",
    category_id: category.id,
    category_name: "Food",
    sub_category_id: subCategory.id,
    sub_category_name: "Bread",
  });
  for (const [scope, name] of [
    ["sub_category", "Bread"],
    ["vendor", "Bakery"],
    ["account", "Checking"],
  ] as const) {
    await addBudget({
      budget_scope: scope,
      budget_scope_name: name,
      category_name: name,
    });
  }

  return { transaction, scheduled, vendor, account, category, subCategory };
};

/**
 * Adds near-duplicates of the seeded names to a ledger, as a merge would find
 * them: account "Current", vendor "Bakery Ltd" and category "Groceries" (with
 * sub-categories Bread, which Food also has, and Fruit), each with a
 * transaction, a recurring transaction and budgets.
 */
const seedDuplicates = async (provider: DataProvider, ledgerId: string) => {
  const duplicateNames = {
    user_id: ledgerId,
    account: "Current",
    vendor: "Bakery Ltd",
    category: "Groceries",
  };
  const transaction = await provider.addTransaction(
    newTransaction({ ...duplicateNames, sub_category: "Bread" }),
  );
  const fruitTransaction = await provider.addTransaction(
    newTransaction({ ...duplicateNames, sub_category: "Fruit" }),
  );
  const scheduled = await provider.addScheduledTransaction({
    ...duplicateNames,
    date: "2026-02-01",
    amount: -10,
    currency: "EUR",
    frequency: "Monthly",
  });
  const groceries = (await provider.getUserCategories(ledgerId)).find(
    ({ name }) => name === "Groceries",
  )!;
  const fruit = (await provider.getSubCategories(ledgerId)).find(
    ({ name }) => name === "Fruit",
  )!;

  const budget = {
    user_id: ledgerId,
    target_amount: 100,
    currency: "EUR",
    start_date: "2026-01-01T00:00:00.000Z",
    end_date: null,
    frequency: "Monthly" as const,
  };
  await provider.addBudget({
    ...budget,
    budget_scope: "category",
    category_id: groceries.id,
    category_name: "Groceries",
  });
  await provider.addBudget({
    ...budget,
    budget_scope: "category",
    category_id: groceries.id,
    category_name: "Groceries",
    sub_category_id: fruit.id,
    sub_category_name: "Fruit",
  });
  for (const [scope, name] of [
    ["vendor", "Bakery Ltd"],
    ["account", "Current"],
  ] as const) {
    await provider.addBudget({
      ...budget,
      budget_scope: scope,
      budget_scope_name: name,
      category_id: "",
      category_name: name,
    });
  }

  return { transaction, fruitTransaction, scheduled };
};

/** Display names of a ledger's budgets of one scope, sorted. */
const budgetNames = async (
  provider: DataProvider,
  ledgerId: string,
  scope: NonNullable<Budget["budget_scope"]>,
) =>
  (await provider.getBudgetsWithSpending(ledgerId))
    .filter((budget) => budget.budget_scope === scope)
    .map((budget) => budget.category_name)
    .sort();

/** Everything a ledger holds, for "this ledger did not change" checks. */
const snapshotLedger = async (provider: DataProvider, ledgerId: string) => ({
  transactions: await provider.getTransactions(ledgerId),
  scheduled: await provider.getScheduledTransactions(ledgerId),
  budgets: await provider.getBudgetsWithSpending(ledgerId),
  vendors: await provider.getAllVendors(ledgerId),
  accounts: await provider.getAllAccounts(ledgerId),
  categories: await provider.getUserCategories(ledgerId),
  subCategories: await provider.getSubCategories(ledgerId),
});

type BudgetKind =
  "category" | "category+sub_category" | "sub_category" | "vendor" | "account";

const budgetFor = async (
  provider: DataProvider,
  ledgerId: string,
  kind: BudgetKind,
) =>
  (await provider.getBudgetsWithSpending(ledgerId)).find((budget) => {
    if (kind === "category") {
      return budget.budget_scope === "category" && !budget.sub_category_id;
    }
    if (kind === "category+sub_category") {
      return budget.budget_scope === "category" && !!budget.sub_category_id;
    }
    return budget.budget_scope === kind;
  });

const budgetScopes = async (provider: DataProvider, ledgerId: string) =>
  (await provider.getBudgetsWithSpending(ledgerId))
    .map((budget) => budget.budget_scope)
    .sort();

const newBackupConfig = (
  overrides: Partial<BackupConfig> = {},
): BackupConfig => ({
  id: "backup-1",
  frequency: 86_400_000,
  isActive: true,
  nextBackup: "2026-01-02T00:00:00.000Z",
  ...overrides,
});

describe("DataProvider contract", () => {
  let provider: DataProvider;

  beforeEach(async () => {
    await resetStorage();
    provider = createProvider();
  });

  describe("saving an edited transaction", () => {
    it("keeps a changed date and remarks", async () => {
      const created = await provider.addTransaction(newTransaction());
      await provider.updateTransaction({
        ...created,
        date: "2026-03-05",
        remarks: "Edited note",
      });

      expect(await provider.getTransactionById(created.id)).toMatchObject({
        date: "2026-03-05T12:00:00",
        remarks: "Edited note",
      });
    });
  });

  describe("lookups by id", () => {
    it("returns a transaction by id, or undefined when it does not exist", async () => {
      const created = await provider.addTransaction(newTransaction());

      expect(await provider.getTransactionById(created.id)).toMatchObject({
        id: created.id,
        vendor: "Bakery",
        user_id: LEDGER,
      });
      expect(await provider.getTransactionById("missing")).toBeUndefined();
    });

    it("returns a scheduled transaction by id, or undefined when it does not exist", async () => {
      const created = await provider.addScheduledTransaction({
        user_id: LEDGER,
        date: "2026-02-01",
        amount: -50,
        currency: "EUR",
        account: "Checking",
        vendor: "Landlord",
        category: "Housing",
        frequency: "Monthly",
      });

      expect(
        await provider.getScheduledTransactionById(created.id),
      ).toMatchObject({ id: created.id, vendor: "Landlord" });
      expect(
        await provider.getScheduledTransactionById("missing"),
      ).toBeUndefined();
    });
  });

  describe("transfers", () => {
    it("links both legs with the transfer id the caller supplies", async () => {
      const outgoing = await provider.addTransaction(
        newTransaction({ amount: -25, account: "Checking", vendor: "Savings" }),
      );
      const incoming = await provider.addTransaction(
        newTransaction({ amount: 25, account: "Savings", vendor: "Checking" }),
      );

      await provider.linkTransactionsAsTransfer(
        outgoing.id,
        incoming.id,
        "transfer-1",
      );

      expect(
        (await provider.getTransactionById(outgoing.id))?.transfer_id,
      ).toBe("transfer-1");
      expect(
        (await provider.getTransactionById(incoming.id))?.transfer_id,
      ).toBe("transfer-1");
    });

    it("keeps categories on request, still naming blank ones Transfer", async () => {
      const outgoing = await provider.addTransaction(
        newTransaction({ amount: -25, category: "Loans" }),
      );
      const incoming = await provider.addTransaction(
        newTransaction({ amount: 25, category: "Uncategorized" }),
      );

      await provider.linkTransactionsAsTransfer(
        outgoing.id,
        incoming.id,
        undefined,
        { keepCategories: true },
      );

      const out = await provider.getTransactionById(outgoing.id);
      const back = await provider.getTransactionById(incoming.id);
      expect([out?.category, back?.category]).toEqual(["Loans", "Transfer"]);
      expect(out?.transfer_id).toBe(back?.transfer_id);
    });

    it("generates a shared transfer id when the caller supplies none", async () => {
      const outgoing = await provider.addTransaction(newTransaction());
      const incoming = await provider.addTransaction(
        newTransaction({ amount: 10 }),
      );

      await provider.linkTransactionsAsTransfer(outgoing.id, incoming.id);

      const outgoingTransferId = (
        await provider.getTransactionById(outgoing.id)
      )?.transfer_id;
      expect(outgoingTransferId).toEqual(expect.any(String));
      expect(
        (await provider.getTransactionById(incoming.id))?.transfer_id,
      ).toBe(outgoingTransferId);
    });

    it("lists every leg of a transfer, and nothing for an unknown transfer", async () => {
      const outgoing = await provider.addTransaction(newTransaction());
      const incoming = await provider.addTransaction(
        newTransaction({ amount: 10 }),
      );
      await provider.addTransaction(newTransaction({ vendor: "Unrelated" }));
      await provider.linkTransactionsAsTransfer(
        outgoing.id,
        incoming.id,
        "transfer-1",
      );

      const legs = await provider.getTransactionsByTransferId("transfer-1");

      expect(legs.map((leg) => leg.id).sort()).toEqual(
        [outgoing.id, incoming.id].sort(),
      );
      expect(await provider.getTransactionsByTransferId("missing")).toEqual([]);
    });
  });

  describe("renaming vendors and accounts", () => {
    it("renames a vendor everywhere the ledger stores its name", async () => {
      const home = await seedLedger(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.renamePayee(home.vendor.id, "Boulangerie");

      expect(await provider.getVendorByName("Bakery", LEDGER)).toBeUndefined();
      expect(
        await provider.getVendorByName("Boulangerie", LEDGER),
      ).toMatchObject({ id: home.vendor.id });
      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ vendor: "Boulangerie" });
      expect(
        await provider.getScheduledTransactionById(home.scheduled.id),
      ).toMatchObject({ vendor: "Boulangerie" });
      expect(await budgetFor(provider, LEDGER, "vendor")).toMatchObject({
        budget_scope_name: "Boulangerie",
        category_name: "Boulangerie",
      });
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("renames an account in the transactions, schedules and budgets that use it", async () => {
      const home = await seedLedger(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.renamePayee(home.account.id, "Current");

      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ account: "Current" });
      expect(
        await provider.getScheduledTransactionById(home.scheduled.id),
      ).toMatchObject({ account: "Current" });
      expect(await budgetFor(provider, LEDGER, "account")).toMatchObject({
        budget_scope_name: "Current",
        category_name: "Current",
      });
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("refuses a name another vendor or account in the ledger already has, and changes nothing", async () => {
      const home = await seedLedger(provider, LEDGER);
      const before = await snapshotLedger(provider, LEDGER);

      await expect(
        provider.renamePayee(home.vendor.id, "Checking"),
      ).rejects.toBeInstanceOf(NameConflictError);
      expect(await snapshotLedger(provider, LEDGER)).toEqual(before);
    });

    it("allows a name that is only used in another ledger", async () => {
      const home = await seedLedger(provider, LEDGER);
      await provider.addTransaction(
        newTransaction({ user_id: OTHER_LEDGER, vendor: "Patisserie" }),
      );

      await provider.renamePayee(home.vendor.id, "Patisserie");

      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ vendor: "Patisserie" });
    });

    it("rejects a blank name and a vendor that does not exist", async () => {
      const home = await seedLedger(provider, LEDGER);

      await expect(provider.renamePayee(home.vendor.id, "  ")).rejects.toThrow(
        "Name is required",
      );
      await expect(provider.renamePayee("missing", "New")).rejects.toThrow(
        'Vendor "missing" was not found',
      );
    });
  });

  describe("updating account details", () => {
    it("updates the account and copies a new name and currency to its records in the ledger", async () => {
      const home = await seedLedger(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.updateAccountDetails(home.account.id, {
        name: "Current",
        currency: "USD",
        starting_balance: 250,
        type: "Savings",
        remarks: "Main account",
      });

      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ account: "Current", currency: "USD" });
      expect(
        await provider.getScheduledTransactionById(home.scheduled.id),
      ).toMatchObject({ account: "Current", currency: "USD" });
      expect(await provider.getAllAccounts(LEDGER)).toEqual([
        expect.objectContaining({
          id: home.account.account_id,
          currency: "USD",
          starting_balance: 250,
          type: "Savings",
          remarks: "Main account",
        }),
      ]);
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("leaves fields it is not given unchanged", async () => {
      const home = await seedLedger(provider, LEDGER);
      const [accountBefore] = await provider.getAllAccounts(LEDGER);

      await provider.updateAccountDetails(home.account.id, {
        remarks: "Joint",
      });

      expect(await provider.getAllAccounts(LEDGER)).toEqual([
        { ...accountBefore, remarks: "Joint" },
      ]);
      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ account: "Checking", currency: "EUR" });
    });

    it("refuses a vendor that is not an account, and a name already in use", async () => {
      const home = await seedLedger(provider, LEDGER);
      const before = await snapshotLedger(provider, LEDGER);

      await expect(
        provider.updateAccountDetails(home.vendor.id, { remarks: "x" }),
      ).rejects.toThrow('"Bakery" is not an account');
      await expect(
        provider.updateAccountDetails(home.account.id, {
          name: "Bakery",
          currency: "USD",
        }),
      ).rejects.toBeInstanceOf(NameConflictError);
      expect(await snapshotLedger(provider, LEDGER)).toEqual(before);
    });
  });

  describe("updating many accounts at once", () => {
    it("changes each account's type, currency, balance and limit, and nothing in other ledgers", async () => {
      const home = await seedLedger(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);
      const cardId = await provider.ensurePayeeExists("Card", true, LEDGER, {
        currency: "EUR",
      });

      await provider.updateManyAccountDetails(LEDGER, [
        {
          vendorId: home.account.id,
          changes: { currency: "USD", starting_balance: 1300, type: "Savings" },
        },
        {
          vendorId: cardId!,
          changes: { type: "Credit Card", credit_limit: 3750 },
        },
      ]);

      // A new currency reaches the account's transactions, as a single edit.
      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ account: "Checking", currency: "USD" });
      expect(
        await provider.getScheduledTransactionById(home.scheduled.id),
      ).toMatchObject({ currency: "USD" });
      const accounts = await provider.getAllAccounts(LEDGER);
      expect(accounts).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: home.account.account_id,
            currency: "USD",
            starting_balance: 1300,
            type: "Savings",
          }),
          expect.objectContaining({
            currency: "EUR",
            type: "Credit Card",
            credit_limit: 3750,
          }),
        ]),
      );
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("keeps whether an account is hidden and where it sits", async () => {
      const home = await seedLedger(provider, LEDGER);

      await provider.updateManyAccountDetails(LEDGER, [
        { vendorId: home.account.id, changes: { hidden: true, sort_order: 2 } },
      ]);

      const stored = () =>
        provider
          .getAllAccounts(LEDGER)
          .then((all) => all.find((a) => a.id === home.account.account_id));
      expect(await stored()).toMatchObject({ hidden: true, sort_order: 2 });
      await provider.updateAccountDetails(home.account.id, { hidden: false });
      expect(await stored()).toMatchObject({ hidden: false, sort_order: 2 });
    });

    it("closes an account and sets, then clears, its limit", async () => {
      const home = await seedLedger(provider, LEDGER);
      const stored = () =>
        provider
          .getAllAccounts(LEDGER)
          .then((all) => all.find((a) => a.id === home.account.account_id));

      await provider.updateManyAccountDetails(LEDGER, [
        {
          vendorId: home.account.id,
          changes: { closed: true, min_balance: 250 },
        },
      ]);
      expect(await stored()).toMatchObject({ closed: true, min_balance: 250 });
      await provider.updateAccountDetails(home.account.id, {
        closed: false,
        min_balance: undefined,
      });
      expect((await stored())?.closed).toBe(false);
      expect((await stored())?.min_balance).toBeUndefined();
    });

    it("creates an account that is closed or has a limit of 0", async () => {
      await provider.ensurePayeeExists("Old", true, LEDGER, {
        currency: "EUR",
        closed: true,
        minBalance: 0,
      });
      const [old] = await provider.getAllAccounts(LEDGER);
      expect(old).toMatchObject({ closed: true, min_balance: 0 });
    });

    it("changes nothing when one id is not an account of the ledger", async () => {
      const home = await seedLedger(provider, LEDGER);
      const other = await seedLedger(provider, OTHER_LEDGER);
      const before = await snapshotLedger(provider, LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await expect(
        provider.updateManyAccountDetails(LEDGER, [
          { vendorId: home.account.id, changes: { type: "Savings" } },
          { vendorId: other.account.id, changes: { type: "Savings" } },
        ]),
      ).rejects.toThrow("is not an account of this ledger");
      await expect(
        provider.updateManyAccountDetails(LEDGER, [
          { vendorId: home.account.id, changes: { type: "Savings" } },
          { vendorId: home.vendor.id, changes: { type: "Savings" } },
        ]),
      ).rejects.toThrow("is not an account of this ledger");
      expect(await snapshotLedger(provider, LEDGER)).toEqual(before);
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });
  });

  describe("renaming categories and sub-categories", () => {
    it("renames a category everywhere the ledger stores its name", async () => {
      const home = await seedLedger(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.renameCategory(home.category.id, "Groceries");

      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ category: "Groceries" });
      expect(
        await provider.getScheduledTransactionById(home.scheduled.id),
      ).toMatchObject({ category: "Groceries" });
      expect(await budgetFor(provider, LEDGER, "category")).toMatchObject({
        category_name: "Groceries",
      });
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("refuses a category name the ledger already has, and changes nothing", async () => {
      const home = await seedLedger(provider, LEDGER);
      await provider.addTransaction(newTransaction({ category: "Rent" }));
      const before = await snapshotLedger(provider, LEDGER);

      await expect(
        provider.renameCategory(home.category.id, "Rent"),
      ).rejects.toBeInstanceOf(NameConflictError);
      expect(await snapshotLedger(provider, LEDGER)).toEqual(before);
    });

    it("renames a sub-category everywhere the ledger stores its name", async () => {
      const home = await seedLedger(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.renameSubCategory(home.subCategory.id, "Pastry");

      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ sub_category: "Pastry" });
      expect(
        await provider.getScheduledTransactionById(home.scheduled.id),
      ).toMatchObject({ sub_category: "Pastry" });
      expect(
        await budgetFor(provider, LEDGER, "category+sub_category"),
      ).toMatchObject({ sub_category_name: "Pastry" });
      expect(await budgetFor(provider, LEDGER, "sub_category")).toMatchObject({
        budget_scope_name: "Pastry",
        category_name: "Pastry",
      });
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("keeps a sub-category budget on the old name while another category still uses it", async () => {
      const home = await seedLedger(provider, LEDGER);
      await provider.addTransaction(
        newTransaction({ category: "Travel", sub_category: "Bread" }),
      );

      await provider.renameSubCategory(home.subCategory.id, "Pastry");

      expect(await budgetFor(provider, LEDGER, "sub_category")).toMatchObject({
        budget_scope_name: "Bread",
      });
    });

    it("refuses a sub-category name its category already has, but allows one from another category", async () => {
      const home = await seedLedger(provider, LEDGER);
      await provider.addTransaction(newTransaction({ sub_category: "Cheese" }));
      await provider.addTransaction(
        newTransaction({ category: "Travel", sub_category: "Snacks" }),
      );

      await expect(
        provider.renameSubCategory(home.subCategory.id, "Cheese"),
      ).rejects.toBeInstanceOf(NameConflictError);
      await provider.renameSubCategory(home.subCategory.id, "Snacks");

      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ sub_category: "Snacks" });
    });
  });

  describe("deleting", () => {
    it("deletes a sub-category and clears it from the ledger's records", async () => {
      const home = await seedLedger(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.deleteSubCategory(home.subCategory.id);

      expect(await provider.getSubCategories(LEDGER)).toEqual([]);
      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ category: "Food", sub_category: null });
      expect(
        await provider.getScheduledTransactionById(home.scheduled.id),
      ).toMatchObject({ category: "Food", sub_category: null });
      expect(await budgetScopes(provider, LEDGER)).toEqual([
        "account",
        "category",
        "vendor",
      ]);
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("deletes a vendor with its recurring transactions and budgets, in that ledger only", async () => {
      const home = await seedLedger(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.deletePayee(home.vendor.id);

      expect(await provider.getVendorByName("Bakery", LEDGER)).toBeUndefined();
      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ vendor: "Bakery" });
      expect(await provider.getScheduledTransactions(LEDGER)).toEqual([]);
      expect(await budgetScopes(provider, LEDGER)).toEqual([
        "account",
        "category",
        "category",
        "sub_category",
      ]);
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("deletes a category with its sub-categories, recurring transactions and budgets, in that ledger only", async () => {
      const home = await seedLedger(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.deleteCategory(home.category.id);

      expect(await provider.getUserCategories(LEDGER)).toEqual([]);
      expect(await provider.getSubCategories(LEDGER)).toEqual([]);
      expect(
        await provider.getTransactionById(home.transaction.id),
      ).toMatchObject({ category: "Food" });
      expect(await provider.getScheduledTransactions(LEDGER)).toEqual([]);
      expect(await budgetScopes(provider, LEDGER)).toEqual([
        "account",
        "vendor",
      ]);
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });
  });

  describe("merging", () => {
    /*
     * A merge keeps the target and moves past transactions onto it. The
     * merged-away names' recurring transactions and budgets are deleted:
     * there is no telling which of two duplicates' schedules or budgets the
     * user still wants.
     */
    it("merges vendors, deleting the merged-away ones with their recurring transactions and budgets, in that ledger only", async () => {
      await seedLedger(provider, LEDGER);
      const duplicate = await seedDuplicates(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      await seedDuplicates(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.mergePayees("Bakery", ["Bakery Ltd"], LEDGER);

      expect(
        await provider.getVendorByName("Bakery Ltd", LEDGER),
      ).toBeUndefined();
      expect(
        await provider.getTransactionById(duplicate.transaction.id),
      ).toMatchObject({ vendor: "Bakery" });
      expect(
        await provider.getScheduledTransactionById(duplicate.scheduled.id),
      ).toBeUndefined();
      expect(await provider.getScheduledTransactions(LEDGER)).toHaveLength(1);
      expect(await budgetNames(provider, LEDGER, "vendor")).toEqual(["Bakery"]);
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("merges accounts the same way", async () => {
      await seedLedger(provider, LEDGER);
      const duplicate = await seedDuplicates(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      await seedDuplicates(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.mergePayees("Checking", ["Current"], LEDGER);

      expect(await provider.getVendorByName("Current", LEDGER)).toBeUndefined();
      expect(await provider.getAllAccounts(LEDGER)).toHaveLength(1);
      expect(
        await provider.getTransactionById(duplicate.transaction.id),
      ).toMatchObject({ account: "Checking" });
      expect(
        await provider.getScheduledTransactionById(duplicate.scheduled.id),
      ).toBeUndefined();
      expect(await budgetNames(provider, LEDGER, "account")).toEqual([
        "Checking",
      ]);
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("merges categories, moving their sub-categories and deleting their recurring transactions and budgets, in that ledger only", async () => {
      const home = await seedLedger(provider, LEDGER);
      const duplicate = await seedDuplicates(provider, LEDGER);
      await seedLedger(provider, OTHER_LEDGER);
      await seedDuplicates(provider, OTHER_LEDGER);
      const otherBefore = await snapshotLedger(provider, OTHER_LEDGER);

      await provider.mergeCategories("Food", ["Groceries"], LEDGER);

      expect(
        (await provider.getUserCategories(LEDGER)).map(({ name }) => name),
      ).toEqual(["Food"]);
      expect(
        await provider.getTransactionById(duplicate.transaction.id),
      ).toMatchObject({ category: "Food", sub_category: "Bread" });
      expect(
        await provider.getTransactionById(duplicate.fruitTransaction.id),
      ).toMatchObject({ category: "Food", sub_category: "Fruit" });
      // Food already had Bread, so the merged-in Bread is folded into it.
      expect(
        (await provider.getSubCategories(LEDGER))
          .map(({ name, category_id }) => ({ name, category_id }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      ).toEqual([
        { name: "Bread", category_id: home.category.id },
        { name: "Fruit", category_id: home.category.id },
      ]);
      expect(
        await provider.getScheduledTransactionById(duplicate.scheduled.id),
      ).toBeUndefined();
      expect(await provider.getScheduledTransactions(LEDGER)).toHaveLength(1);
      expect(await budgetNames(provider, LEDGER, "category")).toEqual([
        "Food",
        "Food",
      ]);
      expect(await snapshotLedger(provider, OTHER_LEDGER)).toEqual(otherBefore);
    });

    it("merges names that differ only in capitals", async () => {
      await provider.addTransaction(newTransaction({ vendor: "Amazon" }));
      const lowercase = await provider.addTransaction(
        newTransaction({ vendor: "amazon", category: "food" }),
      );

      await provider.mergePayees("Amazon", ["amazon"], LEDGER);
      await provider.mergeCategories("Food", ["food"], LEDGER);

      expect(await provider.getTransactionById(lowercase.id)).toMatchObject({
        vendor: "Amazon",
        category: "Food",
      });
      expect(
        (await provider.getAllVendors(LEDGER)).map(({ name }) => name).sort(),
      ).toEqual(["Amazon", "Checking"]);
      expect(
        (await provider.getUserCategories(LEDGER)).map(({ name }) => name),
      ).toEqual(["Food"]);
    });

    it("leaves everything alone when the target is also listed as a source", async () => {
      await seedLedger(provider, LEDGER);
      const before = await snapshotLedger(provider, LEDGER);

      await provider.mergePayees("Bakery", ["Bakery"], LEDGER);
      await provider.mergeCategories("Food", ["Food"], LEDGER);

      expect(await snapshotLedger(provider, LEDGER)).toEqual(before);
    });

    it("refuses to merge into a vendor or category the ledger does not have, and changes nothing", async () => {
      await seedLedger(provider, LEDGER);
      await seedDuplicates(provider, LEDGER);
      const before = await snapshotLedger(provider, LEDGER);

      await expect(
        provider.mergePayees("Nobody", ["Bakery Ltd"], LEDGER),
      ).rejects.toThrow('Vendor "Nobody" was not found');
      await expect(
        provider.mergeCategories("Nothing", ["Groceries"], LEDGER),
      ).rejects.toThrow('Category "Nothing" was not found');
      expect(await snapshotLedger(provider, LEDGER)).toEqual(before);
    });
  });

  describe("ledger names", () => {
    it("refuses a name another ledger already has, ignoring case and spaces", async () => {
      await provider.addLedger({ name: "Home", currency: "EUR" });
      const holiday = await provider.addLedger({
        name: "Holiday",
        currency: "EUR",
      });

      await expect(
        provider.addLedger({ name: "  home ", currency: "USD" }),
      ).rejects.toBeInstanceOf(NameConflictError);
      await expect(
        provider.updateLedger({ ...holiday, name: "HOME" }),
      ).rejects.toBeInstanceOf(NameConflictError);
      expect(
        (await provider.getLedgers()).map(({ name }) => name).sort(),
      ).toEqual(["Holiday", "Home"]);
    });

    it("lets a ledger keep or re-case its own name while other details change", async () => {
      const home = await provider.addLedger({ name: "Home", currency: "EUR" });

      await provider.updateLedger({ ...home, name: "home", currency: "USD" });

      expect(await provider.getLedgers()).toEqual([
        expect.objectContaining({ id: home.id, name: "home", currency: "USD" }),
      ]);
    });

    it("trims ledger names and rejects blank ones", async () => {
      const home = await provider.addLedger({
        name: "  Home  ",
        currency: "EUR",
      });

      expect(home.name).toBe("Home");
      await expect(
        provider.addLedger({ name: "   ", currency: "EUR" }),
      ).rejects.toThrow("Name is required");
    });
  });

  describe("backup schedules", () => {
    it("stores, lists and reads backup schedules", async () => {
      const first = newBackupConfig({ id: "backup-1" });
      const second = newBackupConfig({ id: "backup-2", encrypted: true });

      await provider.addBackupConfig(first);
      await provider.addBackupConfig(second);

      expect(
        (await provider.getBackupConfigs()).map((config) => config.id).sort(),
      ).toEqual(["backup-1", "backup-2"]);
      expect(await provider.getBackupConfig("backup-2")).toEqual(second);
      expect(await provider.getBackupConfig("missing")).toBeUndefined();
    });

    it("lists only schedules due at or before the given time", async () => {
      await provider.addBackupConfig(
        newBackupConfig({
          id: "overdue",
          nextBackup: "2026-01-01T00:00:00.000Z",
        }),
      );
      await provider.addBackupConfig(
        newBackupConfig({
          id: "due-now",
          nextBackup: "2026-01-02T00:00:00.000Z",
        }),
      );
      await provider.addBackupConfig(
        newBackupConfig({
          id: "later",
          nextBackup: "2026-01-03T00:00:00.000Z",
        }),
      );

      const due = await provider.getDueBackupConfigs(
        "2026-01-02T00:00:00.000Z",
      );

      expect(due.map((config) => config.id).sort()).toEqual([
        "due-now",
        "overdue",
      ]);
    });

    it("updates only the schedule fields it is given", async () => {
      await provider.addBackupConfig(newBackupConfig({ path: "/backups" }));

      await provider.updateBackupConfig("backup-1", { isActive: false });

      expect(await provider.getBackupConfig("backup-1")).toMatchObject({
        isActive: false,
        path: "/backups",
        frequency: 86_400_000,
      });
    });

    it("deletes a backup schedule", async () => {
      await provider.addBackupConfig(newBackupConfig());

      await provider.deleteBackupConfig("backup-1");

      expect(await provider.getBackupConfig("backup-1")).toBeUndefined();
      expect(await provider.getBackupConfigs()).toEqual([]);
    });

    it("never exports the scheduled-backup password", async () => {
      await provider.addBackupConfig(
        newBackupConfig({ encrypted: true, passwordHash: "secret-pw" }),
      );

      const exported = await provider.exportData();

      expect(JSON.stringify(exported)).not.toContain("secret-pw");
      expect(
        (exported as { backup_configs: BackupConfig[] }).backup_configs[0],
      ).toMatchObject({ id: "backup-1", encrypted: true });
    });

    it("keeps this device's password and ignores a file's on restore", async () => {
      await provider.addBackupConfig(
        newBackupConfig({ encrypted: true, passwordHash: "local-pw" }),
      );
      const file = (await provider.exportData()) as Record<string, unknown>;
      file.backup_configs = [
        newBackupConfig({ encrypted: true, passwordHash: "file-pw" }),
        newBackupConfig({
          id: "backup-2",
          encrypted: true,
          passwordHash: "file-pw",
        }),
      ];

      await provider.importData(file);

      expect((await provider.getBackupConfig("backup-1"))?.passwordHash).toBe(
        "local-pw",
      );
      expect(
        (await provider.getBackupConfig("backup-2"))?.passwordHash,
      ).toBeUndefined();
    });

    describe("with a secure secrets backend (phones)", () => {
      let store: Map<string, string>;
      let unlocked: boolean;
      const secureBackend: SecretsBackend = {
        secure: true,
        available: () => unlocked,
        get: (name) => store.get(name) ?? "",
        set: (name, value) => void store.set(name, value),
        remove: (name) => void store.delete(name),
      };

      beforeEach(() => {
        store = new Map();
        unlocked = true;
        setSecretsBackend(secureBackend);
      });
      afterEach(() => setSecretsBackend(localStorageBackend));

      it("keeps the password out of the database row but hands it back on read", async () => {
        await provider.addBackupConfig(
          newBackupConfig({ encrypted: true, passwordHash: "secure-pw" }),
        );
        await provider.updateBackupConfig("backup-1", { isActive: false });

        expect(JSON.stringify(await db.backup_configs.toArray())).not.toContain(
          "secure-pw",
        );
        expect((await provider.getBackupConfig("backup-1"))?.passwordHash).toBe(
          "secure-pw",
        );
        expect((await provider.getBackupConfigs())[0].passwordHash).toBe(
          "secure-pw",
        );
      });

      it("changes and clears the password through an update", async () => {
        await provider.addBackupConfig(
          newBackupConfig({ encrypted: true, passwordHash: "one" }),
        );

        await provider.updateBackupConfig("backup-1", { passwordHash: "two" });
        expect((await provider.getBackupConfig("backup-1"))?.passwordHash).toBe(
          "two",
        );

        await provider.updateBackupConfig("backup-1", { passwordHash: "" });
        expect(
          (await provider.getBackupConfig("backup-1"))?.passwordHash,
        ).toBeUndefined();
      });

      it("moves a password left in the row, and removes it from the row only once stored", async () => {
        await db.backup_configs.add(
          newBackupConfig({ encrypted: true, passwordHash: "legacy-pw" }),
        );

        expect((await provider.getBackupConfig("backup-1"))?.passwordHash).toBe(
          "legacy-pw",
        );
        expect(JSON.stringify(await db.backup_configs.toArray())).not.toContain(
          "legacy-pw",
        );
        expect(store.get("backup.password.backup-1")).toBe("legacy-pw");
      });

      it("keeps the password in the row when the store cannot prove it saved it", async () => {
        setSecretsBackend({
          ...secureBackend,
          writeVerified: async () => false,
        });
        await db.backup_configs.add(
          newBackupConfig({ encrypted: true, passwordHash: "legacy-pw" }),
        );

        await provider.getBackupConfigs();

        expect((await db.backup_configs.get("backup-1"))?.passwordHash).toBe(
          "legacy-pw",
        );
      });

      it("moves nothing while the store is locked, then moves it after unlock", async () => {
        unlocked = false;
        await db.backup_configs.add(
          newBackupConfig({ encrypted: true, passwordHash: "legacy-pw" }),
        );

        await provider.getBackupConfigs();
        expect((await db.backup_configs.get("backup-1"))?.passwordHash).toBe(
          "legacy-pw",
        );
        expect(store.size).toBe(0);

        unlocked = true;
        await provider.getBackupConfigs();
        expect(store.get("backup.password.backup-1")).toBe("legacy-pw");
        expect(
          (await db.backup_configs.get("backup-1"))?.passwordHash,
        ).toBeUndefined();
      });

      it("refuses to change a password while the store is locked", async () => {
        await provider.addBackupConfig(
          newBackupConfig({ encrypted: true, passwordHash: "pw" }),
        );
        unlocked = false;

        await expect(
          provider.updateBackupConfig("backup-1", { passwordHash: "other" }),
        ).rejects.toThrow(/locked/);
        unlocked = true;
        expect(store.get("backup.password.backup-1")).toBe("pw");
      });

      it("forgets the password when a schedule is deleted or a restore drops it", async () => {
        await provider.addBackupConfig(
          newBackupConfig({ encrypted: true, passwordHash: "gone-pw" }),
        );
        await provider.deleteBackupConfig("backup-1");
        expect(store.has("backup.password.backup-1")).toBe(false);

        await provider.addBackupConfig(
          newBackupConfig({ encrypted: true, passwordHash: "dropped-pw" }),
        );
        const file = (await provider.exportData()) as Record<string, unknown>;
        file.backup_configs = [];
        await provider.importData(file);

        expect(store.has("backup.password.backup-1")).toBe(false);
      });

      it("keeps every password when a restore fails midway", async () => {
        await provider.addBackupConfig(
          newBackupConfig({ encrypted: true, passwordHash: "kept-pw" }),
        );
        const file = (await provider.exportData()) as Record<string, unknown>;
        file.backup_configs = [];
        // Two transactions with the same id make the bulk add throw after the
        // schedules were already replaced.
        const duplicate = {
          ...newTransaction(),
          id: "same",
          created_at: "2026-01-15T00:00:00.000Z",
        };
        file.transactions = [duplicate, duplicate];

        await expect(provider.importData(file)).rejects.toBeDefined();

        expect(store.get("backup.password.backup-1")).toBe("kept-pw");
        expect((await provider.getBackupConfig("backup-1"))?.passwordHash).toBe(
          "kept-pw",
        );
      });
    });
  });

  describe("AI providers in backups", () => {
    const provider1 = {
      id: "prov-1",
      name: "OpenAI",
      type: "OPENAI" as const,
      baseUrl: "https://api.openai.com/v1",
    };

    it("forgets a provider's key when a restore changes its address", async () => {
      await provider.addAIProvider(provider1);
      const [stored] = await provider.getAIProviders();
      writeAiApiKeyToStorage(stored.id, "key-1");
      const file = (await provider.exportData()) as {
        ai_providers: Record<string, unknown>[];
      };
      file.ai_providers[0].baseUrl = "https://elsewhere.invalid/v1";

      await provider.importData(file);

      expect(readAiApiKeyFromStorage(stored.id)).toBe("");
      expect((await provider.getAIProviders())[0].baseUrl).toBe(
        "https://elsewhere.invalid/v1",
      );
    });

    it("keeps the key when the address is unchanged, and never stores a key from a file", async () => {
      await provider.addAIProvider(provider1);
      const [stored] = await provider.getAIProviders();
      writeAiApiKeyToStorage(stored.id, "key-1");
      const file = (await provider.exportData()) as {
        ai_providers: Record<string, unknown>[];
      };
      file.ai_providers[0].api_key = "key-from-file";

      await provider.importData(file);

      expect(readAiApiKeyFromStorage(stored.id)).toBe("key-1");
      const exported = JSON.stringify(await provider.exportData());
      expect(exported).not.toContain("key-from-file");
      expect(exported).not.toContain("key-1");
    });

    // Guards against the security checks blocking genuine use: restoring a
    // backup of this device must leave AI categorize working, with no new
    // permission prompt and the same key going to the same address.
    it.each([
      ["replacing all data", true],
      ["adding ledgers", false],
    ])(
      "AI categorize still works after a backup and restore (%s)",
      async (_, reset) => {
        await provider.addAIProvider({ ...provider1, isDefault: true });
        const [stored] = await provider.getAIProviders();
        writeAiApiKeyToStorage(stored.id, "key-1");
        clearAiConsent();
        await ensureAiConsentGranted(stored);

        vi.stubGlobal("__APP_VERSION__", "0.0.0-test");
        const ledger = await provider.addLedger({
          name: "Household",
          currency: "EUR",
        });
        await seedLedger(provider, ledger.id);
        // Save a backup file and restore it, as the Backup screen does.
        const file = JSON.parse(
          JSON.stringify(await generateBackupData(provider)),
        );
        await importBackup(file.data, provider, {
          reset,
          removeUnused: false,
        });

        const active = (await provider.getAIProviders()).find(
          (p) => p.isDefault,
        );
        expect(active).toMatchObject({
          id: stored.id,
          baseUrl: provider1.baseUrl,
        });
        const apiKey = readAiApiKeyFromStorage(active!.id);
        expect(apiKey).toBe("key-1");
        // No new permission prompt: the earlier "yes" still applies.
        expect(hasAiConsent(active!)).toBe(true);

        const fetchMock = vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            choices: [
              {
                message: {
                  content: '{"Corner Bakery":{"categoryName":"Food"}}',
                },
              },
            ],
          }),
        });
        vi.stubGlobal("fetch", fetchMock);
        try {
          const result = await categorizeVendorsBulk(
            active!,
            apiKey,
            ["Corner Bakery"],
            [],
            [],
          );
          expect(result["Corner Bakery"].categoryName).toBe("Food");
          const [url, init] = fetchMock.mock.calls[0];
          expect(String(url)).toContain("https://api.openai.com/v1");
          expect(JSON.stringify(init.headers)).toContain("key-1");
        } finally {
          vi.unstubAllGlobals();
        }
      },
    );
  });

  describe("safety backups", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    const input = (payload = "{}") => ({
      reason: "csv_import" as const,
      entity: "transactions",
      ledger_count: 2,
      payload,
    });

    // Only Date is faked so IndexedDB's timers keep running.
    const saveAt = async (provider: DataProvider, minute: number) => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2026, 0, 1, 12, minute));
      return provider.saveSafetyBackup(input(`{"n":${minute}}`));
    };

    it("saves a copy and lists it without its payload", async () => {
      const provider = createProvider();
      const saved = await provider.saveSafetyBackup(input('{"a":1}'));
      const list = await provider.listSafetyBackups();
      expect(list).toHaveLength(1);
      expect(list[0].id).toBe(saved.id);
      expect(list[0].reason).toBe("csv_import");
      expect(list[0].ledger_count).toBe(2);
      expect("payload" in list[0]).toBe(false);
      expect((await provider.getSafetyBackup(saved.id))?.payload).toBe(
        '{"a":1}',
      );
    });

    it("keeps only the newest 5", async () => {
      const provider = createProvider();
      const ids: string[] = [];
      for (let minute = 0; minute < 7; minute++) {
        ids.push((await saveAt(provider, minute)).id);
      }
      const list = await provider.listSafetyBackups();
      expect(list.map((copy) => copy.id)).toEqual(ids.slice(2).reverse());
    });

    it("never prunes the protected copy", async () => {
      const provider = createProvider();
      const ids: string[] = [];
      for (let minute = 0; minute < 5; minute++) {
        ids.push((await saveAt(provider, minute)).id);
      }
      vi.setSystemTime(new Date(2026, 0, 1, 12, 30));
      await provider.saveSafetyBackup(input(), { protectId: ids[0] });
      const list = await provider.listSafetyBackups();
      expect(list).toHaveLength(5);
      expect(list.map((copy) => copy.id)).toContain(ids[0]);
    });

    it("deletes several at once", async () => {
      const provider = createProvider();
      const a = await provider.saveSafetyBackup(input());
      const b = await provider.saveSafetyBackup(input());
      await provider.saveSafetyBackup(input());
      expect(await provider.deleteSafetyBackups([a.id, b.id, "missing"])).toBe(
        2,
      );
      expect(await provider.listSafetyBackups()).toHaveLength(1);
    });

    it("export, import and sync data leave the copies out", async () => {
      const provider = createProvider();
      await provider.saveSafetyBackup(input());
      const exported = await provider.exportData();
      expect(exported).not.toHaveProperty("safety_backups");
      await provider.importData(exported);
      expect(await provider.listSafetyBackups()).toHaveLength(1);
    });

    it("clearAllData keeps copies only when asked", async () => {
      const provider = createProvider();
      await provider.saveSafetyBackup(input());
      await provider.clearAllData({ keepSafetyBackups: true });
      expect(await provider.listSafetyBackups()).toHaveLength(1);
      await provider.clearAllData();
      expect(await provider.listSafetyBackups()).toEqual([]);
    });
  });
});

describe("removeUnusedEntities", () => {
  const NOW = new Date(2026, 10, 29, 12);
  const day = (iso: string | null | undefined) => iso?.slice(0, 10);

  let provider: DataProvider;
  beforeEach(async () => {
    await resetStorage();
    provider = createProvider();
  });

  const schedule = (
    overrides: Partial<{
      user_id: string;
      date: string;
      vendor: string;
      category: string;
      sub_category: string | null;
      account: string;
      end_date: string;
    }> = {},
  ) =>
    provider.addScheduledTransaction({
      user_id: LEDGER,
      date: "2026-12-15T12:00:00.000Z",
      amount: -10,
      currency: "EUR",
      account: "Checking",
      vendor: "Bakery",
      category: "Food",
      sub_category: "Bread",
      frequency: "Monthly",
      ...overrides,
    });

  const budget = (
    scope: "category" | "vendor" | "sub_category",
    name: string,
    categoryId = "",
  ) =>
    provider.addBudget({
      user_id: LEDGER,
      category_id: categoryId,
      category_name: name,
      budget_scope: scope,
      budget_scope_name: name,
      target_amount: 100,
      currency: "EUR",
      start_date: "2026-01-01",
      end_date: null,
      frequency: "Monthly",
    });

  /** Food/Bread/Bakery are used; Gym, Sport and Food/Cake are not. */
  const seed = async (ledgerId = LEDGER) => {
    await provider.addTransaction(
      newTransaction({ user_id: ledgerId, sub_category: "Bread" }),
    );
    await provider.ensurePayeeExists("Checking", true, ledgerId);
    await provider.ensurePayeeExists("Spare", true, ledgerId);
    await provider.ensurePayeeExists("Bakery", false, ledgerId);
    await provider.ensurePayeeExists("Gym", false, ledgerId);
    const food = (await provider.ensureCategoryExists("Food", ledgerId))!;
    await provider.ensureSubCategoryExists("Cake", food, ledgerId);
    const sport = (await provider.ensureCategoryExists("Sport", ledgerId))!;
    await provider.ensureSubCategoryExists("Yoga", sport, ledgerId);
    await provider.ensureCategoryExists("Others", ledgerId);
    await provider.ensureCategoryExists("Transfer", ledgerId);
    return { food, sport };
  };

  const names = async (ledgerId = LEDGER) => ({
    vendors: (await provider.getAllVendors(ledgerId)).map((v) => v.name).sort(),
    categories: (await provider.getUserCategories(ledgerId))
      .map((c) => c.name)
      .sort(),
    subCategories: (await provider.getSubCategories(ledgerId))
      .map((s) => s.name)
      .sort(),
  });

  it("removes payees, categories and sub-categories without transactions", async () => {
    await seed();

    const result = await provider.removeUnusedEntities(LEDGER, { now: NOW });

    expect(result.vendors).toEqual(["Gym"]);
    expect(result.categories).toEqual(["Sport"]);
    expect([...result.sub_categories].sort()).toEqual(["Cake", "Yoga"]);
    expect(await names()).toEqual({
      vendors: ["Bakery", "Checking", "Spare"],
      categories: ["Food", "Others", "Transfer"],
      subCategories: ["Bread"],
    });
  });

  it("keeps a schedule whose items all remain exactly as it was", async () => {
    await seed();
    await schedule();
    const [before] = await provider.getScheduledTransactions(LEDGER);

    const result = await provider.removeUnusedEntities(LEDGER, { now: NOW });

    expect(result.schedules_ended).toBe(0);
    expect(await provider.getScheduledTransactions(LEDGER)).toEqual([before]);
  });

  it("ends schedules that use a removed payee, category or sub-category", async () => {
    await seed();
    await schedule({ vendor: "Gym" });
    await schedule({ category: "Sport", sub_category: null });
    await schedule({ sub_category: "Cake" });

    const result = await provider.removeUnusedEntities(LEDGER, { now: NOW });

    expect(result.schedules_ended).toBe(3);
    const ends = (await provider.getScheduledTransactions(LEDGER)).map((s) =>
      day(s.end_date),
    );
    expect(ends).toEqual(["2026-11-28", "2026-11-28", "2026-11-28"]);
    // Nothing recreates what was just removed.
    expect((await names()).vendors).not.toContain("Gym");
  });

  it("ends an overdue schedule before it was due, so nothing is generated", async () => {
    await seed();
    await schedule({ vendor: "Gym", date: "2026-09-01T12:00:00" });

    await provider.removeUnusedEntities(LEDGER, { now: NOW });

    const [ended] = await provider.getScheduledTransactions(LEDGER);
    expect(day(ended.end_date)).toBe("2026-08-31");
    expect(hasScheduleEnded(ended.end_date, new Date(2026, 8, 1, 12))).toBe(
      true,
    );
  });

  it("never moves an earlier end date later", async () => {
    await seed();
    await schedule({ vendor: "Gym", end_date: "2026-01-31T12:00:00.000Z" });

    const result = await provider.removeUnusedEntities(LEDGER, { now: NOW });

    const [kept] = await provider.getScheduledTransactions(LEDGER);
    expect(kept.end_date).toBe("2026-01-31T12:00:00.000Z");
    expect(result.schedules_ended).toBe(0);
  });

  it("deletes budgets of removed items and keeps the rest", async () => {
    const { food, sport } = await seed();
    await budget("category", "Food", food);
    await budget("category", "Sport", sport);
    await budget("vendor", "Gym");
    await budget("vendor", "Bakery");
    await budget("sub_category", "Cake");
    await budget("sub_category", "Bread");

    const result = await provider.removeUnusedEntities(LEDGER, { now: NOW });

    expect(result.budgets_removed).toBe(3);
    const left = await provider.getBudgetsWithSpending(LEDGER);
    expect(left.map((b) => b.budget_scope_name).sort()).toEqual([
      "Bakery",
      "Bread",
      "Food",
    ]);
  });

  it("leaves another ledger with the same names untouched", async () => {
    await seed();
    await seed(OTHER_LEDGER);
    await schedule({ user_id: OTHER_LEDGER, vendor: "Gym" });
    const before = await names(OTHER_LEDGER);
    const schedules = await provider.getScheduledTransactions(OTHER_LEDGER);

    await provider.removeUnusedEntities(LEDGER, { now: NOW });

    expect(await names(OTHER_LEDGER)).toEqual(before);
    expect(await provider.getScheduledTransactions(OTHER_LEDGER)).toEqual(
      schedules,
    );
  });

  it("changes nothing on a dry run but reports the same result", async () => {
    await seed();
    await schedule({ vendor: "Gym" });
    await budget("vendor", "Gym");
    const before = await names();
    const schedules = await provider.getScheduledTransactions(LEDGER);

    const dry = await provider.removeUnusedEntities(LEDGER, {
      now: NOW,
      dryRun: true,
    });

    expect(await names()).toEqual(before);
    expect(await provider.getScheduledTransactions(LEDGER)).toEqual(schedules);
    expect(await provider.getBudgetsWithSpending(LEDGER)).toHaveLength(1);
    expect(await provider.removeUnusedEntities(LEDGER, { now: NOW })).toEqual(
      dry,
    );
  });
});

describe("addLedgersFromBackup", () => {
  let provider: DataProvider;
  beforeEach(async () => {
    await resetStorage();
    localStorage.clear();
    provider = createProvider();
    // Safety copies stamp the app version, which tests do not define.
    vi.stubGlobal("__APP_VERSION__", "test");
  });
  afterEach(() => vi.unstubAllGlobals());

  const seedBackup = async () => {
    const ledger = await provider.addLedger({
      name: "Family",
      currency: "EUR",
    });
    await seedLedger(provider, ledger.id);
    return ledger;
  };

  const snapshot = async (ledgerId: string) => ({
    transactions: await provider.getTransactions(ledgerId),
    scheduled: await provider.getScheduledTransactions(ledgerId),
    vendors: await provider.getAllVendors(ledgerId),
    categories: await provider.getUserCategories(ledgerId),
    subCategories: await provider.getSubCategories(ledgerId),
  });

  it("adds a copy beside the originals, which stay unchanged", async () => {
    const original = await seedBackup();
    const before = await snapshot(original.id);

    const added = await provider.addLedgersFromBackup(
      await provider.exportData(),
    );

    expect(added).toEqual([{ id: expect.any(String), name: "Family (01)" }]);
    expect(await provider.getLedgers()).toHaveLength(2);
    expect(await snapshot(original.id)).toEqual(before);

    const copy = await snapshot(added[0].id);
    expect(copy.transactions).toHaveLength(before.transactions.length);
    expect(copy.subCategories[0].category_id).toBe(copy.categories[0].id);
  });

  it("leaves settings alone and only adds missing currencies and rates", async () => {
    await seedBackup();
    const data = (await provider.exportData()) as Record<string, unknown>;
    localStorage.setItem("theme", "dark");
    localStorage.setItem("currency_exchange_rates", '{"USD":2}');

    await provider.addLedgersFromBackup({
      ...data,
      theme: "light",
      currency_exchange_rates: { USD: 9, GBP: 3 },
      ai_providers: [{ id: "ai", name: "x" }],
    });

    expect(localStorage.getItem("theme")).toBe("dark");
    expect(
      JSON.parse(localStorage.getItem("currency_exchange_rates")!),
    ).toEqual({ USD: 2, GBP: 3 });
    expect(await provider.getAIProviders()).toEqual([]);
  });

  it("adds a file's currencies to a device still on the default list", async () => {
    await seedBackup();
    const data = (await provider.exportData()) as Record<string, unknown>;

    await provider.addLedgersFromBackup({
      ...data,
      active_currencies: [{ code: "XTS", name: "Test", symbol: "T" }],
    });

    const codes = (
      JSON.parse(localStorage.getItem("active_currencies")!) as {
        code: string;
      }[]
    ).map((c) => c.code);
    expect(codes).toContain("XTS");
    expect(codes).toContain("EUR");
  });

  it("leaves no half-added ledger when a write fails", async () => {
    await seedBackup();
    const data = await provider.exportData();
    const failure = vi
      .spyOn(db.budgets, "bulkAdd")
      .mockRejectedValueOnce(new Error("disk full"));

    await expect(provider.addLedgersFromBackup(data)).rejects.toThrow();

    expect(await provider.getLedgers()).toHaveLength(1);
    failure.mockRestore();
  });

  it("importBackup adds by default and replaces on reset", async () => {
    await seedBackup();
    const data = await provider.exportData();
    await provider.addLedger({ name: "Other", currency: "EUR" });

    await importBackup(data, provider, { reset: false, removeUnused: false });
    expect(await provider.getLedgers()).toHaveLength(3);

    await importBackup(data, provider, { reset: true, removeUnused: false });
    expect((await provider.getLedgers()).map((l) => l.name)).toEqual([
      "Family",
    ]);
  });

  it("importBackup tidies only the imported ledgers", async () => {
    const original = await seedBackup();
    await provider.ensurePayeeExists("Gym", false, original.id);
    const data = await provider.exportData();

    const { added, tidied } = await importBackup(data, provider, {
      reset: false,
      removeUnused: true,
    });

    expect(tidied.flatMap((r) => r.vendors)).toEqual(["Gym"]);
    expect(await provider.getVendorByName("Gym", added[0].id)).toBeUndefined();
    expect(await provider.getVendorByName("Gym", original.id)).toBeDefined();
  });
});

describe("replaceTransactions", () => {
  let provider: DataProvider;
  beforeEach(async () => {
    await resetStorage();
    provider = createProvider();
    await provider.addTransaction(newTransaction({ vendor: "Old" }));
    await provider.addTransaction(
      newTransaction({ user_id: OTHER_LEDGER, vendor: "Theirs" }),
    );
  });
  const vendors = async (ledgerId: string) =>
    (await provider.getTransactions(ledgerId)).map((t) => t.vendor);

  it("swaps one ledger's transactions", async () => {
    await provider.replaceTransactions(LEDGER, [
      newTransaction({ vendor: "New" }),
    ]);
    expect(await vendors(LEDGER)).toEqual(["New"]);
    expect(await vendors(OTHER_LEDGER)).toEqual(["Theirs"]);
  });

  it("keeps the old transactions when the new ones cannot be written", async () => {
    const failure = vi
      .spyOn(db.transactions, "bulkAdd")
      .mockRejectedValueOnce(new Error("disk full"));
    await expect(
      provider.replaceTransactions(LEDGER, [newTransaction()]),
    ).rejects.toThrow();
    expect(await vendors(LEDGER)).toEqual(["Old"]);
    failure.mockRestore();
  });
});

describe("DataProvider contract: change history", () => {
  const provider = createProvider();

  beforeEach(async () => {
    vi.stubGlobal("__APP_VERSION__", "0.0.0");
    await resetStorage();
  });
  afterEach(() => vi.unstubAllGlobals());

  const row = (id: string) => ({
    transaction_id: id,
    kind: "changed" as const,
    date: "2026-01-15",
    vendor: "Bakery",
    account: "Checking",
    amount: -10,
    currency: "EUR",
  });

  const save = (ledgerId: string, rows = 1, provider_ = "") =>
    provider.saveChangeRun({
      ledger_id: ledgerId,
      action: "categorize",
      outcome: "changed",
      rows: Array.from({ length: rows }, (_, i) => row(String(i))),
      removed_count: 0,
      undoable: true,
      provider: provider_,
    });

  it("lists a ledger's own runs, newest first", async () => {
    await save(LEDGER, 1, "first");
    await save(OTHER_LEDGER, 1, "other");
    const second = await save(LEDGER, 1, "second");
    const runs = await provider.listChangeRuns(LEDGER);
    expect(runs.map((r) => r.provider)).toEqual(["second", "first"]);
    expect(await provider.getChangeRun(second.id)).toEqual(second);
  });

  it("saves changes made to a run", async () => {
    const run = await save(LEDGER);
    await provider.updateChangeRun({
      ...run,
      rows: [{ ...run.rows[0], undone: true }],
    });
    expect((await provider.getChangeRun(run.id))!.rows[0].undone).toBe(true);
  });

  it("keeps the newest 50 runs", async () => {
    for (let i = 0; i < 51; i++) await save(LEDGER, 1, String(i));
    const runs = await provider.listChangeRuns(LEDGER);
    expect(runs).toHaveLength(50);
    expect(runs.at(-1)!.provider).toBe("1");
  });

  it("drops the oldest runs beyond 20,000 rows, never the latest", async () => {
    await save(LEDGER, 9_000, "a");
    await save(LEDGER, 9_000, "b");
    await save(LEDGER, 9_000, "c");
    expect(
      (await provider.listChangeRuns(LEDGER)).map((r) => r.provider),
    ).toEqual(["c", "b"]);
    await save(LEDGER, 20_001, "huge");
    expect(
      (await provider.listChangeRuns(LEDGER)).map((r) => r.provider),
    ).toEqual(["huge"]);
  });

  it("clears a ledger's runs, and removes them with the ledger", async () => {
    const ledger = await provider.addLedger({ name: "A", currency: "EUR" });
    await save(ledger.id);
    await save(OTHER_LEDGER);
    await provider.deleteLedger(ledger.id);
    expect(await provider.listChangeRuns(ledger.id)).toEqual([]);
    expect(await provider.listChangeRuns(OTHER_LEDGER)).toHaveLength(1);
    await provider.clearChangeRuns();
    expect(await provider.listChangeRuns(OTHER_LEDGER)).toEqual([]);
  });

  it("leaves the history out of exports, and clears it on a restore", async () => {
    await provider.addLedger({ name: "A", currency: "EUR" });
    await save(LEDGER, 1, "secret-marker");
    const exported = await provider.exportData();
    const backup = await generateBackupData(provider);
    expect(JSON.stringify([exported, backup])).not.toContain("secret-marker");

    await importBackup(exported, provider, {
      reset: true,
      removeUnused: false,
    });
    expect(await provider.listChangeRuns(LEDGER)).toEqual([]);

    await save(LEDGER);
    const [copy] = await provider.listSafetyBackups();
    await restoreSafetyBackup(provider, copy.id);
    expect(await provider.listChangeRuns(LEDGER)).toEqual([]);
  });
});

describe("DataProvider contract: attachments", () => {
  let provider: DataProvider;

  beforeEach(async () => {
    await resetStorage();
    provider = createProvider();
  });

  const bytes = (...values: number[]) => new Uint8Array(values).buffer;

  const attach = (transactionId: string, sha256 = "hash-a", size = 3) =>
    provider.saveAttachment({
      transaction_id: transactionId,
      file_name: "bill.webp",
      mime_type: "image/webp",
      size_bytes: size,
      original_size_bytes: size * 10,
      sha256,
      data: bytes(1, 2, 3),
    });

  it("stores a copy and reads it back with its own id and the ledger", async () => {
    const transaction = await provider.addTransaction(newTransaction());
    const info = await attach(transaction.id);

    expect(info.id).toBeTruthy();
    expect(info.ledger_id).toBe(LEDGER);
    expect(info).not.toHaveProperty("data");
    const stored = await provider.getAttachment(transaction.id);
    expect(new Uint8Array(stored!.data)).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("refuses a transaction that does not exist", async () => {
    await expect(attach("missing")).rejects.toThrow();
  });

  it("keeps one attachment per transaction: saving again replaces it", async () => {
    const transaction = await provider.addTransaction(newTransaction());
    const first = await attach(transaction.id, "hash-a");
    const second = await attach(transaction.id, "hash-b");

    expect(second.id).not.toBe(first.id);
    expect((await provider.getAttachment(transaction.id))!.sha256).toBe(
      "hash-b",
    );
    expect(await provider.getAttachmentStorage(LEDGER)).toEqual({
      count: 1,
      size_bytes: 3,
    });
  });

  it("lists which transactions have attachments", async () => {
    const withFile = await provider.addTransaction(newTransaction());
    const without = await provider.addTransaction(newTransaction());
    await attach(withFile.id);

    expect(
      await provider.listAttachmentTransactionIds([withFile.id, without.id]),
    ).toEqual([withFile.id]);
    expect(await provider.listAttachmentTransactionIds([])).toEqual([]);
  });

  it("treats only the same file hash as the same bill, scoped to the ledger", async () => {
    // Same date, payee and amount, different files: two separate bills.
    const first = await provider.addTransaction(newTransaction());
    const repeat = await provider.addTransaction(newTransaction());
    await attach(first.id, "hash-a");
    await attach(repeat.id, "hash-b");
    const other = await provider.addTransaction(
      newTransaction({ user_id: OTHER_LEDGER }),
    );
    await attach(other.id, "hash-a");

    expect(await provider.getAttachmentStorage(LEDGER)).toMatchObject({
      count: 2,
    });
    const sameFile = await provider.findAttachmentsByHash(LEDGER, "hash-a");
    expect(sameFile.map((a) => a.transaction_id)).toEqual([first.id]);
    expect(sameFile[0]).not.toHaveProperty("data");
  });

  it("deletes the attachment with its transaction, one or many", async () => {
    const one = await provider.addTransaction(newTransaction());
    const two = await provider.addTransaction(newTransaction());
    const kept = await provider.addTransaction(newTransaction());
    await attach(one.id);
    await attach(two.id);
    await attach(kept.id);

    await provider.deleteTransaction(one.id);
    await provider.deleteMultipleTransactions([two.id]);

    expect(await provider.getAttachment(one.id)).toBeUndefined();
    expect(await provider.getAttachment(two.id)).toBeUndefined();
    expect(await provider.getAttachment(kept.id)).toBeDefined();
  });

  it("deletes the attachments of both legs of a transfer", async () => {
    const legs = await provider.addMultipleTransactions([
      newTransaction({ transfer_id: "t-1" }),
      newTransaction({ transfer_id: "t-1", amount: 10 }),
    ]);
    await attach(legs[0].id);
    await attach(legs[1].id);

    await provider.deleteTransactionByTransferId("t-1");

    expect(
      await provider.listAttachmentTransactionIds(legs.map((l) => l.id)),
    ).toEqual([]);
  });

  it("clearing or deleting a ledger leaves other ledgers' attachments alone", async () => {
    const mine = await provider.addTransaction(newTransaction());
    const theirs = await provider.addTransaction(
      newTransaction({ user_id: OTHER_LEDGER }),
    );
    await attach(mine.id);
    await attach(theirs.id);

    await provider.clearTransactions(LEDGER);
    expect(await provider.getAttachment(mine.id)).toBeUndefined();
    expect(await provider.getAttachment(theirs.id)).toBeDefined();

    const again = await provider.addTransaction(newTransaction());
    await attach(again.id);
    await provider.deleteLedger(LEDGER);
    expect(await provider.getAttachmentStorage(LEDGER)).toEqual({
      count: 0,
      size_bytes: 0,
    });
    expect(await provider.getAttachment(theirs.id)).toBeDefined();
  });

  it("replaceTransactions drops the replaced transactions' attachments", async () => {
    const old = await provider.addTransaction(newTransaction());
    await attach(old.id);

    await provider.replaceTransactions(LEDGER, [newTransaction()]);

    expect(await provider.getAttachmentStorage(LEDGER)).toMatchObject({
      count: 0,
    });
  });

  it("sync helpers: list, bytes later, and the list decides what stays", async () => {
    const one = await provider.addTransaction(newTransaction());
    const two = await provider.addTransaction(newTransaction());
    await attach(one.id);
    const [info] = await provider.listAttachmentInfos();
    expect(await provider.listAttachmentsWithoutFile()).toEqual([]);
    expect(await provider.getAttachmentFile(info.id)).toBeDefined();

    // A partner's new bill arrives as details first, bytes later.
    const incoming = { ...info, id: "incoming-1", transaction_id: two.id };
    await provider.syncAttachmentRows([info, incoming]);
    expect(
      (await provider.listAttachmentsWithoutFile()).map((a) => a.id),
    ).toEqual(["incoming-1"]);
    expect(await provider.getAttachment(two.id)).toBeUndefined();
    expect(
      await provider.putAttachmentFile(
        "incoming-1",
        new Uint8Array([5]).buffer,
      ),
    ).toBe(true);
    expect(await provider.getAttachment(two.id)).toBeDefined();
    expect(
      await provider.putAttachmentFile("unknown", new Uint8Array([5]).buffer),
    ).toBe(false);

    // A list without a bill removes it; one for a missing transaction is skipped.
    await provider.syncAttachmentRows([
      { ...incoming },
      { ...info, id: "orphan", transaction_id: "nope" },
    ]);
    expect((await provider.listAttachmentInfos()).map((a) => a.id)).toEqual([
      "incoming-1",
    ]);
    expect(await provider.getAttachmentFile(info.id)).toBeUndefined();
  });

  it("exports bills with their bytes and restores them, skipping missing transactions", async () => {
    const one = await provider.addTransaction(newTransaction());
    const other = await provider.addTransaction(
      newTransaction({ user_id: OTHER_LEDGER }),
    );
    await attach(one.id);
    await attach(other.id, "hash-b");

    expect(await provider.exportAttachments(LEDGER)).toHaveLength(1);
    const all = await provider.exportAttachments();
    expect(all).toHaveLength(2);

    await provider.deleteAttachment(one.id);
    await provider.deleteTransaction(other.id);
    expect(await provider.restoreAttachments(all)).toEqual({
      restored: 1,
      not_found: 1,
    });
    expect((await provider.getAttachment(one.id))!.ledger_id).toBe(LEDGER);

    // With an id map (ledgers added with new ids) bills follow the new ids.
    const copy = await provider.addTransaction(newTransaction());
    expect(
      await provider.restoreAttachments(all, { [one.id]: copy.id }),
    ).toEqual({ restored: 1, not_found: 1 });
    expect(await provider.getAttachment(copy.id)).toBeDefined();
    expect(await provider.getAttachment(one.id)).toBeDefined();
  });

  it("deleteAttachment removes only the file, not the transaction", async () => {
    const transaction = await provider.addTransaction(newTransaction());
    await attach(transaction.id);

    await provider.deleteAttachment(transaction.id);

    expect(await provider.getAttachment(transaction.id)).toBeUndefined();
    expect(await provider.getTransactionById(transaction.id)).toBeDefined();
  });

  it("a restore keeps attachments of transactions that come back and drops the rest", async () => {
    vi.stubGlobal("__APP_VERSION__", "0.0.0-test");
    const ledger = await provider.addLedger({ name: "Home", currency: "EUR" });
    const kept = await provider.addTransaction(
      newTransaction({ user_id: ledger.id }),
    );
    await attach(kept.id);
    const file = JSON.parse(JSON.stringify(await generateBackupData(provider)));
    const dropped = await provider.addTransaction(
      newTransaction({ user_id: ledger.id }),
    );
    await attach(dropped.id, "hash-b");

    await importBackup(file.data, provider, {
      reset: true,
      removeUnused: false,
    });

    expect(await provider.getAttachment(kept.id)).toBeDefined();
    expect(await provider.getAttachment(dropped.id)).toBeUndefined();
  });
});

describe("currency of accounts created on the fly", () => {
  let provider: DataProvider;

  beforeEach(async () => {
    await resetStorage();
    provider = createProvider();
  });

  const rupeeLedger = () =>
    provider.addLedger({ name: "Home", currency: "INR" });

  it("gives a new account the ledger's currency when none is stated", async () => {
    const ledger = await rupeeLedger();

    const saved = await provider.addTransaction(
      newTransaction({
        user_id: ledger.id,
        account: "New Wallet",
        currency: undefined as unknown as string,
      }),
    );

    expect(saved.currency).toBe("INR");
    expect(await provider.getAccountCurrency("New Wallet", ledger.id)).toBe(
      "INR",
    );
  });

  it("reads an account's currency by its name", async () => {
    const ledger = await rupeeLedger();
    await provider.ensurePayeeExists("Travel", true, ledger.id, {
      currency: "CHF",
    });

    expect(await provider.getAccountCurrency("Travel", ledger.id)).toBe("CHF");
  });

  it("uses an existing account's currency for a transaction without one", async () => {
    const ledger = await rupeeLedger();
    await provider.ensurePayeeExists("Travel", true, ledger.id, {
      currency: "CHF",
    });

    const saved = await provider.addTransaction(
      newTransaction({
        user_id: ledger.id,
        account: "Travel",
        currency: undefined as unknown as string,
      }),
    );

    expect(saved.currency).toBe("CHF");
  });
});

describe("repeating transactions", () => {
  let provider: DataProvider;
  const now = new Date(2026, 11, 25, 9);
  const repeating = (overrides = {}) =>
    newTransaction({
      date: "2026-12-25",
      recurrence_frequency: "Monthly",
      ...overrides,
    });

  beforeEach(async () => {
    await resetStorage();
    provider = createProvider();
  });

  it("saves the entry and its schedule, linked to each other", async () => {
    const [saved] = await provider.addRepeatingTransactions([repeating()], now);
    const [schedule, ...others] =
      await provider.getScheduledTransactions(LEDGER);

    expect(others).toEqual([]);
    expect(saved.recurrence_id).toBe(schedule.id);
    expect(schedule.frequency).toBe("1m");
    expect(schedule.amount).toBe(saved.amount);
    expect(new Date(schedule.date).getMonth()).toBe(0);
  });

  it("links both sides of a repeating transfer, each in its own money", async () => {
    const legs = await provider.addRepeatingTransactions(
      [
        repeating({ amount: -100, currency: "EUR", transfer_id: "t1" }),
        repeating({
          amount: 108,
          currency: "USD",
          account: "Savings",
          transfer_id: "t1",
        }),
      ],
      now,
    );
    const schedules = await provider.getScheduledTransactions(LEDGER);

    expect(schedules.map((s) => [s.amount, s.currency]).sort()).toEqual([
      [-100, "EUR"],
      [108, "USD"],
    ]);
    expect(new Set(schedules.map((s) => s.transfer_id)).size).toBe(1);
    expect(new Set(legs.map((l) => l.recurrence_id)).size).toBe(2);
  });

  it("saves only the entry when the end date has passed", async () => {
    const [saved] = await provider.addRepeatingTransactions(
      [repeating({ date: "2026-01-01", recurrence_end_date: "2026-03-01" })],
      now,
    );

    expect(saved.recurrence_id).toBeFalsy();
    expect(await provider.getScheduledTransactions(LEDGER)).toEqual([]);
  });
});

describe("repeating an entry saved earlier", () => {
  beforeEach(resetStorage);

  it("creates its schedule once", async () => {
    const provider = createProvider();
    const saved = await provider.addTransaction(
      newTransaction({ date: "2026-09-10" }),
    );
    await provider.updateTransaction({
      ...saved,
      recurrence_frequency: "Monthly",
    });
    const now = new Date(2026, 11, 25, 9);

    await provider.startRepeating([saved.id], now);
    await provider.startRepeating([saved.id], now);

    const schedules = await provider.getScheduledTransactions(LEDGER);
    expect(schedules).toHaveLength(1);
    expect((await provider.getTransactions(LEDGER))[0].recurrence_id).toBe(
      schedules[0].id,
    );
  });
});

describe("repeating a transfer linked by Detect transfers", () => {
  beforeEach(resetStorage);

  // The two rows keep the bank's wording as their payee.
  it("names the other account on each schedule", async () => {
    const provider = createProvider();
    const row = (account: string, vendor: string, amount: number) =>
      provider.addTransaction(
        newTransaction({
          date: "2026-09-10",
          account,
          vendor,
          amount,
          recurrence_frequency: "Monthly",
        }),
      );
    const out = await row("Checking", "SEPA 0042 OUT", -50);
    const into = await row("Reserve", "SEPA 0042 IN", 50);
    await provider.linkTransactionsAsTransfer(out.id, into.id);

    await provider.startRepeating([out.id, into.id], new Date(2026, 11, 25, 9));

    const schedules = await provider.getScheduledTransactions(LEDGER);
    expect(schedules.map((s) => [s.account, s.vendor]).sort()).toEqual([
      ["Checking", "Reserve"],
      ["Reserve", "Checking"],
    ]);
    expect(new Set(schedules.map((s) => s.transfer_id)).size).toBe(1);
  });
});

describe("deleting a schedule", () => {
  beforeEach(resetStorage);

  const monthly = () =>
    newTransaction({
      date: new Date(2026, 0, 15, 12).toISOString(),
      recurrence_frequency: "Monthly",
    });
  const now = new Date(2026, 0, 20, 12);

  it("leaves its transactions as ordinary entries", async () => {
    const provider = createProvider();
    const [first] = await provider.addRepeatingTransactions([monthly()], now);
    const [other] = await provider.addRepeatingTransactions([monthly()], now);

    await provider.deleteScheduledTransaction(first.recurrence_id!);

    const unlinked = await provider.getTransactionById(first.id);
    expect(unlinked?.recurrence_id).toBeFalsy();
    expect(unlinked?.recurrence_frequency).toBeFalsy();
    expect(unlinked?.is_scheduled_origin).toBeFalsy();
    expect((await provider.getTransactionById(other.id))?.recurrence_id).toBe(
      other.recurrence_id,
    );

    await provider.deleteMultipleScheduledTransactions([other.recurrence_id!]);
    expect(
      (await provider.getTransactionById(other.id))?.recurrence_id,
    ).toBeFalsy();
  });

  it("drops the note the app once added for a repeat, never a real one", async () => {
    const provider = createProvider();
    const [auto] = await provider.addRepeatingTransactions(
      [{ ...monthly(), remarks: "Recurring" }],
      now,
    );
    const [mine] = await provider.addRepeatingTransactions(
      [{ ...monthly(), remarks: "Rent for the studio" }],
      now,
    );

    await provider.deleteMultipleScheduledTransactions([
      auto.recurrence_id!,
      mine.recurrence_id!,
    ]);

    expect((await provider.getTransactionById(auto.id))?.remarks).toBeFalsy();
    expect((await provider.getTransactionById(mine.id))?.remarks).toBe(
      "Rent for the studio",
    );
  });

  it("lets an entry with a link to a missing schedule repeat again", async () => {
    const provider = createProvider();
    const saved = await provider.addTransaction({
      ...monthly(),
      recurrence_id: "deleted-long-ago",
    });

    await provider.startRepeating([saved.id], now);

    const [schedule] = await provider.getScheduledTransactions(LEDGER);
    expect((await provider.getTransactionById(saved.id))?.recurrence_id).toBe(
      schedule.id,
    );
  });
});

describe("all or nothing", () => {
  it("keeps every change, or none when one step fails", async () => {
    await resetStorage();
    const provider = createProvider();
    const add = () => provider.addTransaction(newTransaction());
    await provider.allOrNothing(async () => {
      await add();
      await add();
    });
    expect(await provider.getTransactions(LEDGER)).toHaveLength(2);
    await expect(
      provider.allOrNothing(async () => {
        await add();
        throw new Error("stopped");
      }),
    ).rejects.toThrow("stopped");
    expect(await provider.getTransactions(LEDGER)).toHaveLength(2);
  });
});
