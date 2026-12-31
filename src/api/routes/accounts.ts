import { z } from "zod";
import {
  badRequest,
  conflict,
  currencyCodeSchema,
  json,
  noContent,
  notFound,
  parse,
} from "../http";
import type { RouteDef, RouteContext } from "../router";
import type { AccountDetailsChanges } from "@/types/dataProvider";
import {
  ACCOUNT_TYPES,
  accountBalance,
  loadAccountResources,
  requireLedger,
  type AccountResource,
} from "./shared";

const createSchema = z.object({
  name: z.string().trim().min(1),
  currency: currencyCodeSchema,
  starting_balance: z.number().finite().default(0),
  type: z.enum(ACCOUNT_TYPES).default("Checking"),
  credit_limit: z.number().finite().nonnegative().optional(),
  remarks: z.string().optional(),
  hidden: z.boolean().optional(),
  closed: z.boolean().optional(),
  min_balance: z.number().finite().nullish(),
  sort_order: z.number().int().nonnegative().optional(),
});
const patchSchema = createSchema
  .partial()
  .extend({ credit_limit: z.number().finite().nonnegative().nullish() });

/** One account's changes in a bulk update: no renames or remarks. */
const bulkChangeSchema = z
  .object({
    id: z.string().min(1),
    type: z.enum(ACCOUNT_TYPES).optional(),
    currency: currencyCodeSchema.optional(),
    starting_balance: z.number().finite().optional(),
    credit_limit: z.number().finite().nonnegative().nullish(),
    hidden: z.boolean().optional(),
    closed: z.boolean().optional(),
    min_balance: z.number().finite().nullish(),
    sort_order: z.number().int().nonnegative().optional(),
  })
  .strict();
const bulkPatchSchema = z.object({
  updates: z.array(bulkChangeSchema).min(1).max(1000),
  dry_run: z.boolean().default(false),
});

/**
 * PATCH /ledgers/{id}/accounts: the "Edit selected" button on the Accounts
 * page. Several accounts' type, currency, starting balance and credit limit
 * change in one database transaction; a currency change is copied to each
 * account's transactions, as a single PATCH does.
 */
async function updateManyAccounts(ctx: RouteContext) {
  const { params, services } = ctx;
  await requireLedger(services, params.ledgerId);
  const input = parse(bulkPatchSchema, ctx.body);
  const ids = input.updates.map((update) => update.id);
  const repeated = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (repeated.length > 0) {
    throw badRequest(
      `Each account may appear once in updates: ${[...new Set(repeated)].join(", ")}`,
      { repeated: [...new Set(repeated)] },
    );
  }
  const accounts = await loadAccountResources(services, params.ledgerId);
  const byId = new Map(accounts.map((account) => [account.id, account]));
  const missing = ids.filter((id) => !byId.has(id));
  if (missing.length > 0) throw notFound(`Account(s) ${missing.join(", ")}`);

  const changes = input.updates
    .map((update) => {
      const account = byId.get(update.id)!;
      const change: AccountDetailsChanges = {};
      if (update.type !== undefined && update.type !== account.type)
        change.type = update.type;
      // Only a changed currency needs copying to the account's transactions.
      if (update.currency !== undefined && update.currency !== account.currency)
        change.currency = update.currency;
      if (
        update.starting_balance !== undefined &&
        update.starting_balance !== account.starting_balance
      )
        change.starting_balance = update.starting_balance;
      if (update.credit_limit !== undefined) {
        const limit = update.credit_limit ?? undefined;
        if (limit !== account.credit_limit) change.credit_limit = limit;
      }
      if (update.hidden !== undefined && update.hidden !== account.hidden)
        change.hidden = update.hidden;
      if (update.closed !== undefined && update.closed !== account.closed)
        change.closed = update.closed;
      if (
        update.min_balance !== undefined &&
        update.min_balance !== account.min_balance
      )
        change.min_balance = update.min_balance ?? undefined;
      if (
        update.sort_order !== undefined &&
        update.sort_order !== account.sort_order
      )
        change.sort_order = update.sort_order;
      return { account, change };
    })
    .filter(({ change }) => Object.keys(change).length > 0);

  if (!input.dry_run && changes.length > 0) {
    await services.dataProvider.updateManyAccountDetails(
      params.ledgerId,
      changes.map(({ account, change }) => ({
        vendorId: account.vendor_id,
        changes: change,
      })),
    );
  }
  return json({
    dry_run: input.dry_run,
    updated: changes.length,
    unchanged: input.updates.length - changes.length,
    changes: changes.map(({ account, change }) => ({
      id: account.id,
      name: account.name,
      // Fields set back to "no limit" read as null.
      changes: Object.fromEntries(
        Object.entries(change).map(([key, value]) => [key, value ?? null]),
      ),
    })),
  });
}

async function findAccount({
  params,
  services,
}: RouteContext): Promise<AccountResource> {
  const accounts = await loadAccountResources(services, params.ledgerId);
  const account = accounts.find((a) => a.id === params.accountId);
  if (!account) throw notFound(`Account "${params.accountId}"`);
  return account;
}

const withBalance = async (ctx: RouteContext, account: AccountResource) => {
  const transactions = await ctx.services.dataProvider.getTransactions(
    ctx.params.ledgerId,
  );
  return {
    ...account,
    balance: accountBalance(account, transactions, new Date()),
  };
};

export const accountRoutes: RouteDef[] = [
  {
    method: "GET",
    path: "/ledgers/:ledgerId/accounts",
    summary: "List accounts with current balances",
    handler: async ({ params, services }) => {
      await requireLedger(services, params.ledgerId);
      const [accounts, transactions] = await Promise.all([
        loadAccountResources(services, params.ledgerId),
        services.dataProvider.getTransactions(params.ledgerId),
      ]);
      const now = new Date();
      return json({
        data: accounts.map((a) => ({
          ...a,
          balance: accountBalance(a, transactions, now),
        })),
      });
    },
  },
  {
    method: "POST",
    path: "/ledgers/:ledgerId/accounts",
    summary: "Create an account",
    body: createSchema,
    handler: async (ctx) => {
      const { params, body, services } = ctx;
      await requireLedger(services, params.ledgerId);
      const input = parse(createSchema, body);
      const existing = await services.dataProvider.getVendorByName(
        input.name,
        params.ledgerId,
      );
      if (existing) {
        throw conflict(`"${input.name}" already exists as a vendor or account`);
      }
      const vendorId = await services.dataProvider.ensurePayeeExists(
        input.name,
        true,
        params.ledgerId,
        {
          currency: input.currency,
          startingBalance: input.starting_balance,
          remarks: input.remarks,
          type: input.type,
          creditLimit: input.credit_limit,
          hidden: input.hidden,
          closed: input.closed,
          minBalance: input.min_balance ?? undefined,
        },
      );
      if (input.sort_order !== undefined && vendorId) {
        await services.dataProvider.updateAccountDetails(vendorId, {
          sort_order: input.sort_order,
        });
      }
      const created = (
        await loadAccountResources(services, params.ledgerId)
      ).find((a) => a.vendor_id === vendorId);
      return json(created, 201);
    },
  },
  {
    method: "PATCH",
    path: "/ledgers/:ledgerId/accounts",
    summary:
      "Bulk edit accounts: change the type, currency, starting balance, credit limit, warning limit, hidden or closed flag, or order of many accounts at once, same as Edit selected on the Accounts page (a new currency propagates to their transactions). Body: {updates: [{id, type?, currency?, starting_balance?, credit_limit?, hidden?, closed?, min_balance?, sort_order?}], dry_run?}",
    body: bulkPatchSchema,
    handler: updateManyAccounts,
  },
  {
    method: "GET",
    path: "/ledgers/:ledgerId/accounts/:accountId",
    summary: "Get an account",
    handler: async (ctx) =>
      json(await withBalance(ctx, await findAccount(ctx))),
  },
  {
    method: "PATCH",
    path: "/ledgers/:ledgerId/accounts/:accountId",
    summary:
      "Update an account (a new name or currency propagates to its transactions and recurring transactions)",
    body: patchSchema,
    handler: async (ctx) => {
      const account = await findAccount(ctx);
      const patch = parse(patchSchema, ctx.body);
      await ctx.services.dataProvider.updateAccountDetails(account.vendor_id, {
        ...(patch.name !== undefined && { name: patch.name }),
        // Only a changed currency needs copying to the account's transactions.
        ...(patch.currency !== undefined &&
          patch.currency !== account.currency && { currency: patch.currency }),
        ...(patch.starting_balance !== undefined && {
          starting_balance: patch.starting_balance,
        }),
        ...(patch.type !== undefined && { type: patch.type }),
        ...(patch.remarks !== undefined && { remarks: patch.remarks }),
        ...(patch.credit_limit !== undefined && {
          credit_limit: patch.credit_limit ?? undefined,
        }),
        ...(patch.hidden !== undefined && { hidden: patch.hidden }),
        ...(patch.closed !== undefined && { closed: patch.closed }),
        ...(patch.min_balance !== undefined && {
          min_balance: patch.min_balance ?? undefined,
        }),
        ...(patch.sort_order !== undefined && {
          sort_order: patch.sort_order,
        }),
      });
      return json(await withBalance(ctx, await findAccount(ctx)));
    },
  },
  {
    method: "DELETE",
    path: "/ledgers/:ledgerId/accounts/:accountId",
    summary:
      "Delete an account and its recurring transactions and budgets (past transactions are kept)",
    handler: async (ctx) => {
      const account = await findAccount(ctx);
      await ctx.services.dataProvider.deletePayee(account.vendor_id);
      return noContent();
    },
  },
];
