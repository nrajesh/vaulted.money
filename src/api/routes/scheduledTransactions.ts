import { z } from "zod";
import type { ScheduledTransaction } from "@/types/dataProvider";
import {
  badRequest,
  currencyCodeSchema,
  isoDateSchema,
  json,
  noContent,
  notFound,
  parse,
} from "../http";
import { isOccurrence, nextOccurrence } from "@/utils/forecasting";
import { detectRecurringPatterns } from "@/utils/smartScheduler";
import type { RouteContext, RouteDef } from "../router";
import { loadAccountResources, requireLedger } from "./shared";

/** Same formats the app understands: named, or `<n><d|w|m|y>` such as `2w`. */
const frequencySchema = z
  .string()
  .regex(/^(Daily|Weekly|Monthly|Yearly|One-time|[1-9]\d*[dwmy])$/, {
    message:
      'must be Daily, Weekly, Monthly, Yearly, One-time or a duration like "2w" (d, w, m, y) with a positive number',
  });

const baseSchema = z.object({
  /** Next occurrence. The app creates the real transaction when it is due. */
  date: isoDateSchema,
  amount: z.number().finite(),
  account: z.string().trim().min(1),
  vendor: z.string().trim().min(1),
  category: z.string().trim().min(1),
  sub_category: z.string().trim().nullish(),
  frequency: frequencySchema,
  end_date: isoDateSchema.nullish(),
  remarks: z.string().nullish(),
  currency: currencyCodeSchema.optional(),
  ignored_dates: z.array(isoDateSchema).optional(),
  /**
   * true when a payee that shares an account's name is a normal payment, not a
   * transfer ("Transfer between my accounts" off in the app).
   */
  single_sided: z.boolean().optional(),
});
const patchSchema = baseSchema.partial();

/** An end date before the first occurrence would make the schedule never run. */
function requireEndAfterStart(
  date: string,
  endDate: string | null | undefined,
) {
  if (endDate && endDate.slice(0, 10) < date.slice(0, 10)) {
    throw badRequest('"end_date" must not be before "date"');
  }
}

async function find(ctx: RouteContext): Promise<ScheduledTransaction> {
  await requireLedger(ctx.services, ctx.params.ledgerId);
  const item = await ctx.services.dataProvider.getScheduledTransactionById(
    ctx.params.scheduledId,
  );
  if (!item || item.user_id !== ctx.params.ledgerId) {
    throw notFound(`Scheduled transaction "${ctx.params.scheduledId}"`);
  }
  return item;
}

/** Adds `next_date`: the next day it will post, null when none is left. */
const withNextDate = (schedule: ScheduledTransaction) => ({
  ...schedule,
  next_date: nextOccurrence(schedule),
});

/** The schedule and, for a transfer kept as two schedules, its other side. */
async function bothSides(ctx: RouteContext, schedule: ScheduledTransaction) {
  if (!schedule.transfer_id) return [schedule];
  const all = await ctx.services.dataProvider.getScheduledTransactions(
    ctx.params.ledgerId,
  );
  return all.filter((s) => s.transfer_id === schedule.transfer_id);
}

const skipSchema = z.object({
  /** Which occurrence. Left out: the next one. */
  date: isoDateSchema.optional(),
});

/** Makes sure the account and vendor exist, as the UI does when saving. */
async function ensurePayees(
  ctx: RouteContext,
  account: string,
  vendor: string,
  currency: string,
) {
  const dp = ctx.services.dataProvider;
  await dp.ensurePayeeExists(account, true, ctx.params.ledgerId, { currency });
  await dp.ensurePayeeExists(vendor, false, ctx.params.ledgerId);
}

export const scheduledTransactionRoutes: RouteDef[] = [
  {
    method: "GET",
    path: "/ledgers/:ledgerId/scheduled-transactions",
    summary:
      "List recurring (scheduled) transactions, each with next_date, the next day it will post",
    handler: async ({ params, services }) => {
      await requireLedger(services, params.ledgerId);
      return json({
        data: (
          await services.dataProvider.getScheduledTransactions(params.ledgerId)
        ).map(withNextDate),
      });
    },
  },
  {
    method: "GET",
    path: "/ledgers/:ledgerId/scheduled-transactions/suggestions",
    summary:
      "Suggest recurring transactions found in the last year of history, as Auto-Schedule in the app does; changes nothing",
    handler: async ({ params, services }) => {
      await requireLedger(services, params.ledgerId);
      const dp = services.dataProvider;
      const [transactions, existing] = await Promise.all([
        dp.getTransactions(params.ledgerId),
        dp.getScheduledTransactions(params.ledgerId),
      ]);
      // Same rules as the app: three or more regular payments with the same
      // payee, category and account, and no schedule for them yet. Send a
      // suggestion to POST scheduled-transactions to create it. A transfer is
      // one suggestion, from the account the money leaves: a schedule whose
      // payee is an account posts both sides.
      const patterns = detectRecurringPatterns(transactions, existing).filter(
        (pattern) => !pattern.transfer_id || pattern.amount < 0,
      );
      return json({
        data: patterns.map((pattern) => ({
          date: pattern.date,
          frequency: pattern.frequency,
          amount: pattern.amount,
          currency: pattern.currency,
          account: pattern.account,
          vendor: pattern.vendor,
          category: pattern.category,
          sub_category: pattern.sub_category ?? null,
        })),
      });
    },
  },
  {
    method: "POST",
    path: "/ledgers/:ledgerId/scheduled-transactions",
    summary: "Create a recurring transaction",
    body: baseSchema,
    handler: async (ctx) => {
      const ledger = await requireLedger(ctx.services, ctx.params.ledgerId);
      const input = parse(baseSchema, ctx.body);
      requireEndAfterStart(input.date, input.end_date);
      const accounts = await loadAccountResources(ctx.services, ledger.id);
      const currency =
        input.currency ??
        accounts.find((a) => a.name === input.account)?.currency ??
        ledger.currency;
      await ensurePayees(ctx, input.account, input.vendor, currency);
      const created = await ctx.services.dataProvider.addScheduledTransaction({
        user_id: ledger.id,
        date: input.date,
        amount: input.amount,
        currency,
        account: input.account,
        vendor: input.vendor,
        category: input.category,
        sub_category: input.sub_category ?? null,
        frequency: input.frequency,
        end_date: input.end_date ?? null,
        remarks: input.remarks ?? null,
        ignored_dates: input.ignored_dates ?? [],
        ...(input.single_sided ? { single_sided: true } : {}),
      });
      return json(withNextDate(created), 201);
    },
  },
  {
    method: "GET",
    path: "/ledgers/:ledgerId/scheduled-transactions/:scheduledId",
    summary: "Get a recurring transaction",
    handler: async (ctx) => json(withNextDate(await find(ctx))),
  },
  {
    method: "PATCH",
    path: "/ledgers/:ledgerId/scheduled-transactions/:scheduledId",
    summary: "Update a recurring transaction",
    body: patchSchema,
    handler: async (ctx) => {
      const existing = await find(ctx);
      const patch = parse(patchSchema, ctx.body);
      const updated: ScheduledTransaction = {
        ...existing,
        ...Object.fromEntries(
          Object.entries(patch).filter(([, v]) => v !== undefined),
        ),
      };
      requireEndAfterStart(updated.date, updated.end_date);
      await ensurePayees(
        ctx,
        updated.account,
        updated.vendor,
        updated.currency,
      );
      await ctx.services.dataProvider.updateScheduledTransaction(updated);
      return json(withNextDate(updated));
    },
  },
  {
    method: "POST",
    path: "/ledgers/:ledgerId/scheduled-transactions/:scheduledId/skip",
    summary:
      'Skip one date of a recurring transaction ("Skip date" in the app): the given date, or the next one; a transfer skips on both sides',
    body: skipSchema,
    handler: async (ctx) => {
      const existing = await find(ctx);
      const input = parse(skipSchema, ctx.body ?? {});
      if (existing.frequency === "One-time") {
        throw badRequest("A one-time schedule has nothing to skip; delete it");
      }
      const next = nextOccurrence(existing);
      const date = input.date ?? next;
      if (!date) throw badRequest("This schedule has no dates left to skip");
      if (!isOccurrence(existing, date)) {
        throw badRequest(
          `${date.slice(0, 10)} is not one of its dates${next ? `; the next one is ${next}` : ""}`,
        );
      }
      let updated = existing;
      for (const side of await bothSides(ctx, existing)) {
        const ignored = new Set(side.ignored_dates ?? []);
        ignored.add(date);
        const saved = { ...side, ignored_dates: [...ignored] };
        await ctx.services.dataProvider.updateScheduledTransaction(saved);
        if (saved.id === existing.id) updated = saved;
      }
      return json(withNextDate(updated));
    },
  },
  {
    method: "DELETE",
    path: "/ledgers/:ledgerId/scheduled-transactions/:scheduledId",
    summary:
      'Delete a recurring transaction ("Delete series" in the app; created transactions are kept, a transfer goes on both sides)',
    handler: async (ctx) => {
      const sides = await bothSides(ctx, await find(ctx));
      await ctx.services.dataProvider.deleteMultipleScheduledTransactions(
        sides.map((side) => side.id),
      );
      return noContent();
    },
  },
];
