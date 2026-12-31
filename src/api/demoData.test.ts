import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { generateDiverseDemoData } from "@/utils/demoDataGenerator";
import { missedPayments } from "@/utils/missedPayments";
import { handleApiRequest } from "./handleRequest";
import type { ApiResponse, HttpMethod } from "./http";

(globalThis as { __APP_VERSION__?: string }).__APP_VERSION__ = "test";

/**
 * Writes the demo into the real Dexie provider, then runs the app's own tools
 * (through the Local API, which shares their logic) to prove the demo actually
 * exercises them. If a feature is added to the demo's story but the tool cannot
 * see it, these tests say so.
 */
const dataProvider = new LocalDataProvider();
const call = (
  method: HttpMethod,
  path: string,
  body?: unknown,
  query: Record<string, string> = {},
): Promise<ApiResponse> =>
  handleApiRequest(
    { method, path: `/api/v1${path}`, query, body },
    { dataProvider },
  );
const json = async <T = Record<string, unknown>>(
  response: Promise<ApiResponse>,
): Promise<T> => {
  const res = await response;
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return res.body as T;
};

const NOW = new Date();
let ledgers: { id: string; name: string }[] = [];
let home: string;

beforeAll(async () => {
  await db.open();
  localStorage.clear();
  const progress: number[] = [];
  await generateDiverseDemoData(
    dataProvider,
    (p) => progress.push(p.progress),
    {
      now: NOW,
      seed: 42,
    },
  );
  expect(progress[progress.length - 1]).toBe(100);
  ledgers = (await json<{ data: typeof ledgers }>(call("GET", "/ledgers")))
    .data;
  home = ledgers.find((l) => l.name === "Home Budget")!.id;
}, 240_000);

describe("demo attached bills", () => {
  it("attaches readable PDF receipts that the API reports", async () => {
    const storage = await dataProvider.getAttachmentStorage(home);
    expect(storage.count).toBe(4);
    const list = await json<{
      data: { id: string; has_attachment: boolean }[];
    }>(
      call("GET", `/ledgers/${home}/transactions`, undefined, {
        limit: "1000",
      }),
    );
    const attached = list.data.filter((t) => t.has_attachment);
    expect(attached.length).toBeGreaterThan(0);
    const file = await dataProvider.getAttachment(attached[0].id);
    expect(file?.mime_type).toBe("application/pdf");
    expect(new TextDecoder().decode(file!.data).startsWith("%PDF-")).toBe(true);
    expect(file?.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});

// First: later tests change the demo data and restore backups.
describe("demo change history", () => {
  it("has a categorize run that points at real demo transactions", async () => {
    const runs = await dataProvider.listChangeRuns(home);
    expect(runs.map((r) => r.action).sort()).toEqual([
      "categorize",
      "generate_budgets",
    ]);
    for (const ledger of await dataProvider.getLedgers())
      expect(await dataProvider.listChangeRuns(ledger.id)).not.toEqual([]);
    const run = runs.find((r) => r.action === "categorize")!;
    expect(run).toMatchObject({ action: "categorize", outcome: "changed" });
    expect(run.rows.length).toBeGreaterThanOrEqual(3);
    for (const row of run.rows) {
      const now = (await dataProvider.getTransactionById(row.transaction_id))!;
      expect(row.after!.category).toBe(now.category);
      expect(row.date).toBe(now.date);
      expect(row.before!.category).toBe("Uncategorized");
    }
    expect(new Set(run.rows.map((r) => r.source))).toEqual(
      new Set(["history", "ai"]),
    );
  });
});

describe("demo data in the real app", () => {
  it("asks about missed payments in every ledger", async () => {
    const waiting: Record<string, number> = {};
    for (const { id, name } of ledgers) {
      const payments = missedPayments(
        await dataProvider.getScheduledTransactions(id),
        await dataProvider.getTransactions(id),
      );
      waiting[name] = payments.length;
    }
    // A transfer is asked about once.
    expect(waiting).toEqual({
      "Home Budget": 3,
      "Child Budget": 7,
      Offshore: 2,
      "Freelance Studio": 2,
    });
  });

  it("has budget history to ask about, with missed and skipped budgets", async () => {
    const history = await json<{
      data: {
        name: string;
        periods: { in_progress: boolean }[];
        summary: { periods_counted: number; periods_missed: number };
      }[];
      skipped: { name: string }[];
    }>(call("GET", `/ledgers/${home}/budgets/history`));
    const byName = new Map(history.data.map((b) => [b.name, b]));
    // The two long-running monthly budgets have several finished months.
    for (const name of ["Groceries", "Dining Out / Restaurants"]) {
      const budget = byName.get(name)!;
      expect(budget.summary.periods_counted, name).toBeGreaterThanOrEqual(4);
      expect(budget.periods.at(-1)!.in_progress, name).toBe(true);
    }
    // At least one budget is missed in a finished month.
    expect(history.data.some((b) => b.summary.periods_missed > 0)).toBe(true);
    // The one-time trip budget is not a repeating period.
    expect(history.skipped.map((b) => b.name)).toContain("Travel");
  });

  it("creates all four ledgers with their accounts", async () => {
    expect(ledgers.map((l) => l.name).sort()).toEqual(
      ["Child Budget", "Freelance Studio", "Home Budget", "Offshore"].sort(),
    );
    const accounts = await json<{
      data: { name: string; type: string; currency: string; balance: number }[];
    }>(call("GET", `/ledgers/${home}/accounts`));
    expect(accounts.data.map((a) => a.type).sort()).toEqual(
      [
        "Checking",
        "Checking",
        "Checking", // the hidden, dormant account
        "Credit Card",
        "Investment",
        "Other",
        "Savings",
        "Savings", // the closed one
      ].sort(),
    );
    const checking = accounts.data.find((a) => a.name === "Joint Checking")!;
    expect(checking.balance).toBeGreaterThan(0);
  });

  it("detects the refund that looks like a transfer, but only as a suggestion", async () => {
    const result = await json<{
      pairs_found: number;
      linked: number;
      pairs: { accounts: string[] }[];
    }>(
      call("POST", `/ledgers/${home}/transactions/detect-transfers`, {
        dry_run: true,
      }),
    );
    expect(result.linked).toBe(0);
    expect(result.pairs_found).toBeGreaterThanOrEqual(1);
    expect(
      result.pairs.some(
        (p) =>
          p.accounts.includes("Rewards Credit Card") &&
          p.accounts.includes("Joint Checking"),
      ),
    ).toBe(true);
  });

  it("offers categories for the uncategorised imports from vendor history", async () => {
    const result = await json<{
      mapping?: Record<string, { categoryName: string }>;
      categorized?: number;
    }>(
      call("POST", `/ledgers/${home}/transactions/categorize-missing`, {
        dry_run: true,
      }),
    );
    expect(JSON.stringify(result)).toContain("Groceries");
  });

  it("finds the double-posted schedule instance", async () => {
    const result = await json<{ duplicates_found: number }>(
      call("POST", `/ledgers/${home}/transactions/cleanup-duplicates`, {
        dry_run: true,
      }),
    );
    expect(result.duplicates_found).toBe(1);
  });

  it("suggests merging vendors that differ only by case or punctuation", async () => {
    const result = await json<{ data: { names: string[] }[] }>(
      call("GET", `/ledgers/${home}/vendors/duplicates`),
    );
    const groups = result.data.map((g) => g.names.join("|"));
    for (const expected of [
      /Dillkraut/i,
      /Amberline/i,
      /Mac.?s Burgers/i,
      /Caf.? Roma/i,
    ]) {
      expect(
        groups.some((g) => expected.test(g)),
        `${expected} in ${JSON.stringify(groups)}`,
      ).toBe(true);
    }
  });

  it("lists unused vendors and categories for clean-up", async () => {
    const vendors = await json<{ data: { name: string }[] }>(
      call("GET", `/ledgers/${home}/vendors/unused`),
    );
    expect(vendors.data.map((v) => v.name)).toContain("Old Landlord Meier");
    const categories = await json<{ data: { name: string }[] }>(
      call("GET", `/ledgers/${home}/categories/unused`),
    );
    expect(categories.data.map((c) => c.name)).toContain("Hobbies");
  });

  it("computes spending for every budget kind without errors", async () => {
    const { data } = await json<{
      data: {
        budget_scope?: string;
        spent_amount: number;
        is_active?: boolean;
      }[];
    }>(call("GET", `/ledgers/${home}/budgets`));
    expect(data.length).toBeGreaterThanOrEqual(12);
    for (const b of data) expect(Number.isFinite(b.spent_amount)).toBe(true);
    const spentSomewhere = data.filter((b) => b.spent_amount !== 0);
    // Monthly budgets have barely started in the first week of a month, so only
    // ask for spending in most of them once the month is under way.
    expect(spentSomewhere.length).toBeGreaterThanOrEqual(
      NOW.getDate() > 7 ? 5 : 1,
    );
  });

  it("makes analytics, insights and reports meaningful across years", async () => {
    const analytics = await json<{
      totals: { income: number; expenses: number; transactionCount: number };
      series: unknown[];
      byCategory: { category: string }[];
    }>(
      call("GET", `/ledgers/${home}/analytics`, undefined, {
        group_by: "month",
        exclude_transfers: "true",
      }),
    );
    expect(analytics.totals.income).toBeGreaterThan(0);
    expect(analytics.totals.expenses).toBeGreaterThan(0);
    expect(analytics.series.length).toBeGreaterThan(48);
    expect(analytics.byCategory.map((c) => c.category)).not.toContain(
      "Transfer",
    );
    await json(call("GET", `/ledgers/${home}/insights`));
    const netWorth = await json<{ netWorth: number }>(
      call("GET", `/ledgers/${home}/reports/net-worth`),
    );
    expect(netWorth.netWorth).toBeGreaterThan(0);
  });

  it("gives the same spending total on every screen, with the demo's transfers left out", async () => {
    // The demo moves money between its own accounts. Overview, Reports and
    // Charts must agree on the same period, so the API (which shares their
    // rule) is asked the same question three ways.
    const to = NOW.toISOString().slice(0, 10);
    const from = `${NOW.getFullYear() - 1}-01-01`;
    const totals = (extra: Record<string, string> = {}) =>
      json<{ totals: { expenses: number; income: number } }>(
        call("GET", `/ledgers/${home}/analytics`, undefined, {
          from,
          to,
          ...extra,
        }),
      );
    const without = await totals();
    const withTransfers = await totals({ include_transfers: "true" });
    const report = await json<{ totalExpenses: number; totalIncome: number }>(
      call("GET", `/ledgers/${home}/reports/income-expense`, undefined, {
        from,
        to,
      }),
    );

    expect(withTransfers.totals.expenses).toBeGreaterThan(
      without.totals.expenses,
    );
    expect(report.totalExpenses).toBeCloseTo(without.totals.expenses, 2);
    expect(report.totalIncome).toBeCloseTo(without.totals.income, 2);
  });

  it("round-trips through a backup, symbols and all", async () => {
    const exported = await call("GET", "/backups/export", undefined, {
      ledger_id: home,
    });
    const text = exported.file!.content;
    expect(text).toContain("“risotto & salad”");
    expect(text).toContain("<urgent>");
    const parsed = JSON.parse(text);
    expect(parsed.data.transactions.length).toBeGreaterThan(3000);
  });

  it("exports CSV that a spreadsheet cannot run as a formula", async () => {
    const csv = (await call("GET", `/ledgers/${home}/transactions/export`))
      .file!.content;
    const risky = csv
      .split("\n")
      .filter((line) => /;[=+\-@][A-Za-z(]/.test(line));
    expect(risky).toHaveLength(0);
    expect(csv).toContain("'=split with flatmate");
  });

  // Store screenshots open the Backup screen after generating the demo, so it
  // must show a safety copy rather than an empty list.
  it("leaves a demo_data safety copy for the Backup screen", async () => {
    const copies = (
      await json<{ items: { reason: string; ledger_count: number }[] }>(
        call("GET", "/backups/safety"),
      )
    ).items;
    expect(copies).toHaveLength(1);
    expect(copies[0].reason).toBe("demo_data");
  });

  it("keeps the demo going: running it again replaces, not duplicates", async () => {
    await generateDiverseDemoData(dataProvider, () => undefined, {
      now: NOW,
      seed: 43,
    });
    const again = (
      await json<{ data: { name: string }[] }>(call("GET", "/ledgers"))
    ).data;
    expect(again).toHaveLength(4);

    // The second run copied the first demo (all four ledgers) and kept the
    // earlier copy through the wipe: newest first.
    const copies = (
      await json<{ items: { reason: string; ledger_count: number }[] }>(
        call("GET", "/backups/safety"),
      )
    ).items;
    expect(copies.map((copy) => copy.reason)).toEqual([
      "demo_data",
      "demo_data",
    ]);
    expect(copies[0].ledger_count).toBe(4);
  }, 240_000);
});
