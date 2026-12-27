import { z } from "zod";
import { syncTransferLeg } from "@/utils/transferSync";
import { withSafetyBackup } from "@/utils/safetyBackup";
import { recordChanges } from "@/utils/changeHistory";
import type { Transaction } from "@/types/dataProvider";
import {
  badRequest,
  currencyCodeSchema,
  dateParam,
  flag,
  isoDateSchema,
  json,
  noContent,
  notFound,
  numberParam,
  parse,
} from "../http";
import { dayOf, TRANSFER_CATEGORY } from "../compute/shared";
import { countsAsSpendingOrIncome } from "@/utils/spendingTotals";
import { computeRunningBalances } from "@/utils/runningBalance";
import type { RouteContext, RouteDef } from "../router";
import {
  getTransactionInLedger,
  loadAccountResources,
  requireLedger,
} from "./shared";

const MAX_PAGE = 1000;

const txSchema = z.object({
  date: isoDateSchema,
  amount: z.number().finite(),
  account: z.string().trim().min(1),
  vendor: z.string().trim().min(1),
  category: z.string().trim().min(1),
  sub_category: z.string().trim().nullish(),
  remarks: z.string().nullish(),
  currency: currencyCodeSchema.optional(),
});
const patchSchema = txSchema.partial();
/** A single new transaction may repeat, as in the Add transaction window. */
const createSchema = txSchema.extend({
  recurrence_frequency: z
    .enum(["None", "Daily", "Weekly", "Monthly", "Quarterly", "Yearly"])
    .optional(),
  recurrence_end_date: isoDateSchema.nullish(),
});
const clearSchema = z
  .object({
    /** Only count what would go; change nothing. */
    dry_run: z.boolean().default(false),
    /** Required unless dry_run. */
    confirm_delete: z.boolean().default(false),
  })
  // A misspelt field must not be ignored on a call that deletes everything.
  .strict();

const bulkSchema = z.object({
  transactions: z.array(txSchema).min(1).max(MAX_PAGE),
});
const transferSchema = z.object({
  from_account: z.string().trim().min(1),
  to_account: z.string().trim().min(1),
  amount: z.number().finite().positive(),
  /** Amount credited to the destination when the two currencies differ. */
  to_amount: z.number().finite().positive().optional(),
  date: isoDateSchema,
  remarks: z.string().nullish(),
});

/**
 * Creates a transaction through the DataProvider (which auto-creates missing
 * categories, vendors and accounts, exactly as the UI does). The currency
 * defaults to the account's, then the ledger's.
 */
async function createTransaction(
  ctx: RouteContext,
  input: z.output<typeof txSchema>,
  ledgerCurrency: string,
) {
  const accounts = await loadAccountResources(
    ctx.services,
    ctx.params.ledgerId,
  );
  const currency =
    input.currency ??
    accounts.find((a) => a.name === input.account)?.currency ??
    ledgerCurrency;
  const row = {
    user_id: ctx.params.ledgerId,
    date: input.date,
    amount: input.amount,
    currency,
    account: input.account,
    vendor: input.vendor,
    category: input.category,
    sub_category: input.sub_category ?? null,
    remarks: input.remarks ?? null,
  };
  const { recurrence_frequency, recurrence_end_date } = input as z.output<
    typeof createSchema
  >;
  if (!recurrence_frequency || recurrence_frequency === "None") {
    return ctx.services.dataProvider.addTransaction(row);
  }
  const [saved] = await ctx.services.dataProvider.addRepeatingTransactions([
    {
      ...row,
      recurrence_frequency,
      recurrence_end_date: recurrence_end_date ?? undefined,
    },
  ]);
  return saved;
}

/** Import artefacts carry a "split-" id and are not real linked transfers. */
const isLinkedTransfer = (
  t: Transaction,
): t is Transaction & { transfer_id: string } =>
  Boolean(t.transfer_id) && !t.transfer_id!.startsWith("split-");

/** The other leg of a transfer, looked up inside the ledger only. */
async function transferLegs(
  services: RouteContext["services"],
  ledgerId: string,
  tx: Transaction,
): Promise<Transaction[]> {
  if (!isLinkedTransfer(tx)) return [];
  return (
    await services.dataProvider.getTransactionsByTransferId(tx.transfer_id)
  ).filter((leg) => leg.user_id === ledgerId);
}

export function filterTransactions(
  all: Transaction[],
  q: Record<string, string>,
) {
  const from = dateParam("from", q.from);
  const to = dateParam("to", q.to);
  const min = numberParam("min_amount", q.min_amount);
  const max = numberParam("max_amount", q.max_amount);
  const search = q.search?.toLowerCase();
  const type = q.type?.toLowerCase();
  if (type && type !== "income" && type !== "expense") {
    throw badRequest('Query parameter "type" must be "income" or "expense"');
  }
  return all.filter((t) => {
    const day = dayOf(t.date);
    if (from && day < from) return false;
    if (to && day > to) return false;
    if (q.account && t.account !== q.account) return false;
    if (q.vendor && t.vendor !== q.vendor) return false;
    if (q.category && t.category !== q.category) return false;
    if (q.sub_category && t.sub_category !== q.sub_category) return false;
    if (min !== undefined && t.amount < min) return false;
    if (max !== undefined && t.amount > max) return false;
    if (type === "income" && t.amount < 0) return false;
    if (type === "expense" && t.amount >= 0) return false;
    if (flag(q.exclude_transfers) && !countsAsSpendingOrIncome(t)) return false;
    if (search) {
      const haystack = [
        t.vendor,
        t.category,
        t.account,
        t.remarks,
        t.sub_category,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

/**
 * Adds `has_attachment` (a bill attached in the app, spec 036). The bill itself
 * is uploaded, downloaded and removed at `.../attachment` (attachments.ts).
 */
async function withAttachmentFlags<T extends { id: string }>(
  services: Parameters<RouteDef["handler"]>[0]["services"],
  transactions: T[],
): Promise<(T & { has_attachment: boolean })[]> {
  const attached = new Set(
    await services.dataProvider.listAttachmentTransactionIds(
      transactions.map((t) => t.id),
    ),
  );
  return transactions.map((t) => ({
    ...t,
    has_attachment: attached.has(t.id),
  }));
}

/**
 * Adds `balance_after`: the account's balance, in its own currency, right
 * after this transaction (the Balance column in the app). It is worked out
 * from the whole ledger, never from the filter or page, so it is the same
 * whichever rows you ask for.
 */
async function withBalanceAfter<T extends { id: string }>(
  services: RouteContext["services"],
  ledgerId: string,
  transactions: T[],
): Promise<(T & { balance_after: number | null })[]> {
  const [all, accounts] = await Promise.all([
    services.dataProvider.getTransactions(ledgerId),
    loadAccountResources(services, ledgerId),
  ]);
  const balances = computeRunningBalances(
    all,
    new Map(
      accounts.map((account) => [
        account.name.trim().toLowerCase(),
        account.starting_balance ?? 0,
      ]),
    ),
  );
  return transactions.map((t) => ({
    ...t,
    balance_after: balances.get(t.id) ?? null,
  }));
}

export const transactionRoutes: RouteDef[] = [
  {
    method: "GET",
    path: "/ledgers/:ledgerId/transactions",
    summary:
      "List transactions, each with has_attachment and balance_after, the account balance after it (filters: from, to, account, vendor, category, sub_category, min_amount, max_amount, type, search, exclude_transfers, limit, offset)",
    query: {
      from: "Earliest date, YYYY-MM-DD",
      to: "Latest date, YYYY-MM-DD",
      account: "Exact account name",
      vendor: "Exact vendor name",
      category: "Exact category name",
      sub_category: "Exact sub-category name",
      min_amount: "Minimum amount (signed)",
      max_amount: "Maximum amount (signed)",
      type: "income or expense",
      search: "Text to find in vendor, category, account, remarks",
      exclude_transfers: "true to hide transfers",
      limit: "Page size, 1-1000 (default 100)",
      offset: "Rows to skip",
    },
    handler: async ({ params, query, services }) => {
      await requireLedger(services, params.ledgerId);
      const limit = Math.min(
        Math.max(numberParam("limit", query.limit) ?? 100, 1),
        MAX_PAGE,
      );
      const offset = Math.max(numberParam("offset", query.offset) ?? 0, 0);
      const matches = filterTransactions(
        await services.dataProvider.getTransactions(params.ledgerId),
        query,
      );
      const page = matches.slice(offset, offset + limit);
      return json({
        data: await withBalanceAfter(
          services,
          params.ledgerId,
          await withAttachmentFlags(services, page),
        ),
        total: matches.length,
        limit,
        offset,
      });
    },
  },
  {
    method: "POST",
    path: "/ledgers/:ledgerId/transactions",
    summary:
      "Create a transaction; recurrence_frequency also schedules the repeats",
    body: createSchema,
    handler: async (ctx) => {
      const ledger = await requireLedger(ctx.services, ctx.params.ledgerId);
      const input = parse(createSchema, ctx.body);
      if (
        input.recurrence_end_date &&
        input.recurrence_end_date.slice(0, 10) < input.date.slice(0, 10)
      ) {
        throw badRequest('"recurrence_end_date" must not be before "date"');
      }
      const [created] = await withBalanceAfter(ctx.services, ledger.id, [
        await createTransaction(ctx, input, ledger.currency),
      ]);
      return json(created, 201);
    },
  },
  {
    method: "POST",
    path: "/ledgers/:ledgerId/transactions/clear",
    summary:
      "Delete all transactions of a ledger (clear or empty it). Accounts, payees, categories, schedules and budgets stay. A safety copy is kept first. Body: {dry_run?, confirm_delete?}",
    body: clearSchema,
    handler: async (ctx) => {
      const ledger = await requireLedger(ctx.services, ctx.params.ledgerId);
      const input = parse(clearSchema, ctx.body);
      const dp = ctx.services.dataProvider;
      const count = (await dp.getTransactions(ledger.id)).length;
      if (input.dry_run) {
        return json({ dry_run: true, would_delete: count });
      }
      if (!input.confirm_delete) {
        throw badRequest(
          'This deletes data. Preview with "dry_run": true, then repeat with "confirm_delete": true.',
        );
      }
      if (count === 0) return json({ dry_run: false, deleted: 0 });
      await withSafetyBackup(
        dp,
        { reason: "delete_all", required: true },
        async () => {
          await recordChanges(
            dp,
            {
              ledgerId: ledger.id,
              action: "delete_all",
              countRemovalsOnly: true,
            },
            () => dp.clearTransactions(ledger.id),
          );
        },
      );
      return json({ dry_run: false, deleted: count });
    },
  },
  {
    method: "POST",
    path: "/ledgers/:ledgerId/transactions/bulk",
    summary: `Create up to ${MAX_PAGE} transactions in one call`,
    body: bulkSchema,
    handler: async (ctx) => {
      const ledger = await requireLedger(ctx.services, ctx.params.ledgerId);
      const { transactions } = parse(bulkSchema, ctx.body);
      const created: Transaction[] = [];
      for (const input of transactions) {
        created.push(await createTransaction(ctx, input, ledger.currency));
      }
      return json(
        {
          data: await withBalanceAfter(ctx.services, ledger.id, created),
          count: created.length,
        },
        201,
      );
    },
  },
  {
    method: "POST",
    path: "/ledgers/:ledgerId/transactions/transfer",
    summary: "Create a linked transfer between two accounts",
    body: transferSchema,
    handler: async (ctx) => {
      const ledger = await requireLedger(ctx.services, ctx.params.ledgerId);
      const input = parse(transferSchema, ctx.body);
      if (input.from_account === input.to_account) {
        throw badRequest("Source and destination accounts must differ");
      }
      const accounts = await loadAccountResources(
        ctx.services,
        ctx.params.ledgerId,
      );
      const from = accounts.find((a) => a.name === input.from_account);
      const to = accounts.find((a) => a.name === input.to_account);
      if (!from) throw notFound(`Account "${input.from_account}"`);
      if (!to) throw notFound(`Account "${input.to_account}"`);
      if (from.currency !== to.currency && input.to_amount === undefined) {
        throw badRequest(
          `Accounts use different currencies (${from.currency} / ${to.currency}); provide "to_amount"`,
        );
      }

      if (
        from.currency === to.currency &&
        input.to_amount !== undefined &&
        input.to_amount !== input.amount
      ) {
        throw badRequest(
          '"to_amount" only applies when the accounts use different currencies',
        );
      }

      const dp = ctx.services.dataProvider;
      const common = {
        user_id: ctx.params.ledgerId,
        date: input.date,
        category: TRANSFER_CATEGORY,
        remarks: input.remarks ?? null,
      };
      const outgoing = await dp.addTransaction({
        ...common,
        amount: -input.amount,
        account: from.name,
        vendor: to.name,
        currency: from.currency || ledger.currency,
      });
      const incoming = await dp.addTransaction({
        ...common,
        amount: input.to_amount ?? input.amount,
        account: to.name,
        vendor: from.name,
        currency: to.currency || ledger.currency,
      });
      await dp.linkTransactionsAsTransfer(outgoing.id, incoming.id);
      const transferId = (await dp.getTransactionById(outgoing.id))
        ?.transfer_id;
      return json({ transfer_id: transferId, outgoing, incoming }, 201);
    },
  },
  {
    method: "DELETE",
    path: "/ledgers/:ledgerId/transactions/transfer/:transferId",
    summary: "Delete both legs of a transfer",
    handler: async ({ params, services }) => {
      await requireLedger(services, params.ledgerId);
      const legsInLedger = (
        await services.dataProvider.getTransactionsByTransferId(
          params.transferId,
        )
      ).filter((leg) => leg.user_id === params.ledgerId);
      if (legsInLedger.length === 0) {
        throw notFound(`Transfer "${params.transferId}"`);
      }
      await services.dataProvider.deleteTransactionByTransferId(
        params.transferId,
      );
      return noContent();
    },
  },
  {
    method: "GET",
    path: "/ledgers/:ledgerId/transactions/:transactionId",
    summary: "Get a transaction (with has_attachment and balance_after)",
    handler: async ({ params, services }) => {
      await requireLedger(services, params.ledgerId);
      const [transaction] = await withBalanceAfter(
        services,
        params.ledgerId,
        await withAttachmentFlags(services, [
          await getTransactionInLedger(
            services,
            params.ledgerId,
            params.transactionId,
          ),
        ]),
      );
      return json(transaction);
    },
  },
  {
    method: "PATCH",
    path: "/ledgers/:ledgerId/transactions/:transactionId",
    summary:
      "Update a transaction (on a linked transfer the other leg follows what you changed, like the app)",
    body: patchSchema,
    handler: async ({ params, body, services }) => {
      await requireLedger(services, params.ledgerId);
      const existing = await getTransactionInLedger(
        services,
        params.ledgerId,
        params.transactionId,
      );
      const patch = parse(patchSchema, body);
      const dp = services.dataProvider;

      // Keep the lookup tables in step when a patch introduces new names.
      if (patch.category && patch.category !== existing.category) {
        await dp.ensureCategoryExists(patch.category, params.ledgerId);
      }
      if (patch.vendor && patch.vendor !== existing.vendor) {
        await dp.ensurePayeeExists(patch.vendor, false, params.ledgerId);
      }
      if (patch.account && patch.account !== existing.account) {
        await dp.ensurePayeeExists(patch.account, true, params.ledgerId, {
          currency: patch.currency ?? existing.currency,
        });
      }

      const updated: Transaction = {
        ...existing,
        ...Object.fromEntries(
          Object.entries(patch).filter(([, v]) => v !== undefined),
        ),
      };
      await dp.updateTransaction(updated);

      // Same rules as editing a transfer in the app (see syncTransferLeg).
      const otherLeg = (
        await transferLegs(services, params.ledgerId, existing)
      ).find((leg) => leg.id !== existing.id);
      if (otherLeg) {
        const accounts = (await dp.getAllVendors(params.ledgerId)).filter(
          (vendor) => vendor.is_account,
        );
        await dp.updateTransaction(
          syncTransferLeg(
            existing,
            updated,
            otherLeg,
            new Set(accounts.map((account) => account.name)),
          ),
        );
      }
      const [withBalance] = await withBalanceAfter(services, params.ledgerId, [
        updated,
      ]);
      return json(withBalance);
    },
  },
  {
    method: "DELETE",
    path: "/ledgers/:ledgerId/transactions/:transactionId",
    summary:
      "Delete a transaction and its attached bill (deleting one leg of a transfer deletes both, like the app); series=true also deletes the schedule it came from",
    query: {
      series:
        'true to also delete its schedule, so it never comes back ("Delete series" in the app); earlier transactions stay',
    },
    handler: async ({ params, query, services }) => {
      await requireLedger(services, params.ledgerId);
      const existing = await getTransactionInLedger(
        services,
        params.ledgerId,
        params.transactionId,
      );
      // Deleting one leg of a transfer deletes both, as the app does; a lone
      // leg would leave the account balances out of step.
      const legs = await transferLegs(services, params.ledgerId, existing);
      const going = legs.length > 1 ? legs : [existing];

      if (flag(query.series)) {
        const all = await services.dataProvider.getScheduledTransactions(
          params.ledgerId,
        );
        const own = all.filter((s) =>
          going.some((leg) => leg.recurrence_id === s.id),
        );
        if (own.length === 0) {
          throw badRequest(
            "This transaction does not come from a schedule; delete it without series=true",
          );
        }
        const pairs = new Set(own.map((s) => s.transfer_id).filter(Boolean));
        await services.dataProvider.deleteMultipleScheduledTransactions(
          all
            .filter((s) => own.includes(s) || pairs.has(s.transfer_id))
            .map((s) => s.id),
        );
      }
      await services.dataProvider.deleteMultipleTransactions(
        going.map((leg) => leg.id),
      );
      return noContent();
    },
  },
];
