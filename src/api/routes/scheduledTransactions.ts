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
import { formatDateToYYYYMMDD } from "@/lib/utils";
import { settleMissed } from "@/utils/missedPayments";
import {
  isMonthBased,
  readRepeatOn,
  REPEAT_ON_PATTERN,
  settleRule,
} from "@/utils/repeatRule";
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
  /**
   * For months and years, the day it falls on: "1" to "31" (the last day of a
   * shorter month), or a place and a day such as "last-weekday".
   */
  repeat_on: z
    .string()
    .regex(REPEAT_ON_PATTERN, {
      message:
        'must be a day of the month ("1" to "31") or first, second, third, fourth or last with a day, such as "first-monday", "last-day", "last-weekday" or "last-weekend"',
    })
    .nullish(),
  /** Moves a day of the month off a weekend: Friday before or Monday after. */
  weekend_rule: z.enum(["before", "after"]).nullish(),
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

const missedSchema = z.object({
  /** "add" records it on the day it was due; "skip" leaves it out. */
  action: z.enum(["add", "skip"]),
  /** Which missed day. Left out: all of them. */
  date: isoDateSchema.optional(),
});

/** Refuses a day that the interval cannot use, rather than dropping it. */
function requireMonthsForDay(
  schedule: Pick<
    ScheduledTransaction,
    "frequency" | "repeat_on" | "weekend_rule"
  >,
) {
  if (
    (schedule.repeat_on || schedule.weekend_rule) &&
    !isMonthBased(schedule.frequency)
  ) {
    throw badRequest(
      '"repeat_on" and "weekend_rule" need a frequency in months or years',
    );
  }
}

/** Refuses a weekend rule on a named day, which already says what it is. */
function requireDayOfMonthForWeekends(
  schedule: Pick<ScheduledTransaction, "repeat_on" | "weekend_rule">,
) {
  if (schedule.weekend_rule && readRepeatOn(schedule.repeat_on)) {
    throw badRequest(
      `"weekend_rule" needs a day of the month; this schedule repeats on "${schedule.repeat_on}"`,
    );
  }
}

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
      requireMonthsForDay(input);
      requireDayOfMonthForWeekends(input);
      const { date } = settleRule(input);
      requireEndAfterStart(date, input.end_date);
      const accounts = await loadAccountResources(ctx.services, ledger.id);
      const currency =
        input.currency ??
        accounts.find((a) => a.name === input.account)?.currency ??
        ledger.currency;
      await ensurePayees(ctx, input.account, input.vendor, currency);
      const created = await ctx.services.dataProvider.addScheduledTransaction({
        user_id: ledger.id,
        date,
        amount: input.amount,
        currency,
        account: input.account,
        vendor: input.vendor,
        category: input.category,
        sub_category: input.sub_category ?? null,
        frequency: input.frequency,
        ...(input.repeat_on && { repeat_on: input.repeat_on }),
        ...(input.weekend_rule && { weekend_rule: input.weekend_rule }),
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
      requireMonthsForDay({
        frequency: patch.frequency ?? existing.frequency,
        repeat_on: patch.repeat_on,
        weekend_rule: patch.weekend_rule,
      });
      // Only one that is sent: naming a day clears a weekend rule already set.
      requireDayOfMonthForWeekends({
        repeat_on:
          patch.repeat_on === undefined ? existing.repeat_on : patch.repeat_on,
        weekend_rule: patch.weekend_rule,
      });
      const updated: ScheduledTransaction = settleRule(
        {
          ...existing,
          ...Object.fromEntries(
            Object.entries(patch).filter(([, v]) => v !== undefined),
          ),
        },
        // A day of the month sent along is meant, also when it is the old one.
        patch.repeat_on ? undefined : existing,
      );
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
    method: "POST",
    path: "/ledgers/:ledgerId/scheduled-transactions/:scheduledId/missed",
    summary:
      'Answer missed payments, the due days in missed_dates that passed while the app was closed: "add" records them on their own day, "skip" leaves them out ("Add" and "Skip" under Missed payments in the app)',
    body: missedSchema,
    handler: async (ctx) => {
      const existing = await find(ctx);
      const input = parse(missedSchema, ctx.body ?? {});
      const days = [
        ...new Set((existing.missed_dates ?? []).map(formatDateToYYYYMMDD)),
      ];
      const day = input.date && formatDateToYYYYMMDD(input.date);
      if (day && !days.includes(day)) {
        throw badRequest(
          `${day} is not a missed day of this schedule${days.length ? `; it has ${days.join(", ")}` : ""}`,
        );
      }
      const { settled } = await settleMissed(
        ctx.services.dataProvider,
        ctx.params.ledgerId,
        (day ? [day] : days).map((each) => ({
          scheduleId: existing.id,
          day: each,
        })),
        input.action === "add",
      );
      return json({ settled, schedule: withNextDate(await find(ctx)) });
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
