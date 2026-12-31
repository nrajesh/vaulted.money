import { formatDateToYYYYMMDD } from "@/lib/utils";
import { format } from "date-fns";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { handleApiRequest } from "./handleRequest";
import type { ApiResponse, HttpMethod } from "./http";
import { makeSafetyBackup } from "@/utils/safetyBackup";
import { getPendingAiConsent, requestAiConsent } from "@/utils/aiConsent";

vi.mock("@/utils/billScan/readBillText", async () => ({
  createBillReader: (await import("@/tests/fakeBillReader"))
    .fakeCreateBillReader,
}));
vi.mock("@/utils/statementImport/readStatementPdf", async (original) => ({
  ...(await original<object>()),
  readStatementPdf: (await import("@/tests/fakeStatementReader"))
    .fakeReadStatementPdf,
}));

/** Says "yes" to the app's AI permission prompt for this provider and address. */
const allowAi = async (id: string, baseUrl: string) => {
  const answer = requestAiConsent({ id, name: "AI", baseUrl });
  getPendingAiConsent()?.answer(true);
  await answer;
};

(globalThis as { __APP_VERSION__?: string }).__APP_VERSION__ = "test";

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

const ok = async <T = Record<string, unknown>>(
  response: Promise<ApiResponse>,
  status = 200,
): Promise<T> => {
  const res = await response;
  expect(res.status, JSON.stringify(res.body)).toBe(status);
  return res.body as T;
};

const clearAll = async () => {
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
  localStorage.clear();
};

interface Ledger {
  id: string;
}
interface Entity {
  id: string;
  name?: string;
  [key: string]: unknown;
}

let ledgerCount = 0;
/** Ledger names must be unique, so each test ledger gets its own. */
const createLedger = (currency = "USD") =>
  ok<Ledger>(
    call("POST", "/ledgers", { name: `Home ${++ledgerCount}`, currency }),
    201,
  );

describe("router", () => {
  beforeEach(clearAll);

  it("lists endpoints at the index", async () => {
    const body = await ok<{ routes: { method: string; path: string }[] }>(
      call("GET", ""),
    );
    expect(body.routes.length).toBeGreaterThan(40);
    expect(body.routes).toContainEqual(
      expect.objectContaining({ method: "GET", path: "/api/v1/ledgers" }),
    );
  });

  it("reports liveness and the app version on /health", async () => {
    vi.stubGlobal("__APP_VERSION__", "9.8.7");
    const body = await ok<{ status: string; version: string }>(
      call("GET", "/health"),
    );
    expect(body).toEqual({ status: "ok", version: "9.8.7" });
    vi.unstubAllGlobals();
  });

  it("returns 404 for unknown endpoints and 405 for wrong methods", async () => {
    expect((await call("GET", "/nope")).status).toBe(404);
    expect((await call("PUT", "/ledgers")).status).toBe(405);
  });

  it("returns 400 with details for invalid bodies", async () => {
    const res = await call("POST", "/ledgers", { name: "" });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: "validation_error" } });
  });

  it("prefers literal segments over :params", async () => {
    const ledger = await createLedger();
    // "merge" must hit the merge handler, not be read as a vendor id.
    const res = await call("POST", `/ledgers/${ledger.id}/vendors/merge`, {
      target: "A",
      sources: ["B"],
    });
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).toContain("Vendor(s)");
  });
});

describe("ledgers, accounts, vendors, categories", () => {
  beforeEach(clearAll);

  it("manages ledgers", async () => {
    const ledger = await createLedger("EUR");
    const patched = await ok<Entity>(
      call("PATCH", `/ledgers/${ledger.id}`, { name: "Renamed" }),
    );
    expect(patched.name).toBe("Renamed");
    expect((await call("GET", "/ledgers/missing")).status).toBe(404);
    expect((await call("DELETE", `/ledgers/${ledger.id}`)).status).toBe(204);
    expect(
      (await ok<{ data: unknown[] }>(call("GET", "/ledgers"))).data,
    ).toEqual([]);
  });

  it("rejects a ledger name another ledger has, ignoring case, with 409", async () => {
    const family = await ok<Ledger>(
      call("POST", "/ledgers", { name: "Family", currency: "EUR" }),
      201,
    );
    const other = await createLedger();

    expect(
      (await call("POST", "/ledgers", { name: " family ", currency: "USD" }))
        .status,
    ).toBe(409);
    expect(
      (await call("PATCH", `/ledgers/${other.id}`, { name: "FAMILY" })).status,
    ).toBe(409);
    expect(
      (await call("PATCH", `/ledgers/${family.id}`, { currency: "USD" }))
        .status,
    ).toBe(200);
  });

  it("merges vendors and categories, deleting the merged-away ones' recurring transactions and budgets", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}`;
    for (const [vendor, category] of [
      ["Gym", "Health"],
      ["Gym Ltd", "Fitness"],
    ]) {
      const names = { account: "Wallet", vendor, category };
      await ok(
        call("POST", `${base}/transactions`, {
          ...names,
          date: "2020-03-01",
          amount: -30,
        }),
        201,
      );
      await ok(
        call("POST", `${base}/scheduled-transactions`, {
          ...names,
          date: "2030-01-01",
          amount: -30,
          frequency: "Monthly",
        }),
        201,
      );
      await ok(
        call("POST", `${base}/budgets`, {
          budget_scope: "vendor",
          scope_name: vendor,
          target_amount: 50,
        }),
        201,
      );
      await ok(
        call("POST", `${base}/budgets`, { category, target_amount: 80 }),
        201,
      );
    }

    expect(
      (
        await call("POST", `${base}/vendors/merge`, {
          target: "Gym",
          sources: ["Gym Ltd"],
        })
      ).status,
    ).toBe(204);
    expect(
      (
        await call("POST", `${base}/categories/merge`, {
          target: "Health",
          sources: ["Fitness"],
        })
      ).status,
    ).toBe(204);

    const list = async (resource: string) =>
      (await ok<{ data: Entity[] }>(call("GET", `${base}/${resource}`))).data;
    expect(
      (await list("transactions")).map(({ vendor, category }) => ({
        vendor,
        category,
      })),
    ).toEqual([
      { vendor: "Gym", category: "Health" },
      { vendor: "Gym", category: "Health" },
    ]);
    expect(
      (await list("scheduled-transactions")).map(({ vendor }) => vendor),
    ).toEqual(["Gym"]);
    expect(
      (await list("budgets")).map(({ category_name }) => category_name).sort(),
    ).toEqual(["Gym", "Health"]);
  });

  it("creates accounts with balances, rejects duplicates and propagates renames", async () => {
    const ledger = await createLedger();
    const account = await ok<Entity>(
      call("POST", `/ledgers/${ledger.id}/accounts`, {
        name: "Checking",
        currency: "USD",
        starting_balance: 1000,
      }),
      201,
    );
    expect(
      (
        await call("POST", `/ledgers/${ledger.id}/accounts`, {
          name: "Checking",
          currency: "USD",
        })
      ).status,
    ).toBe(409);

    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2020-01-05",
        amount: -250,
        account: "Checking",
        vendor: "Grocer",
        category: "Food",
      }),
      201,
    );

    const fetched = await ok<Entity>(
      call("GET", `/ledgers/${ledger.id}/accounts/${account.id}`),
    );
    expect(fetched.balance).toBe(750);

    await ok(
      call("PATCH", `/ledgers/${ledger.id}/accounts/${account.id}`, {
        name: "Main",
      }),
    );
    const txs = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`),
    );
    expect(txs.data[0].account).toBe("Main");
  });

  it("hides and orders accounts", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}/accounts`;
    const account = await ok<Entity>(
      call("POST", base, { name: "Old", currency: "USD", hidden: true }),
      201,
    );
    expect(account.hidden).toBe(true);

    const patched = await ok<Entity>(
      call("PATCH", `${base}/${account.id}`, { hidden: false, sort_order: 3 }),
    );
    expect(patched).toMatchObject({ hidden: false, sort_order: 3 });

    await ok(
      call("PATCH", base, { updates: [{ id: account.id, hidden: true }] }),
    );
    expect(
      await ok<Entity>(call("GET", `${base}/${account.id}`)),
    ).toMatchObject({ hidden: true, sort_order: 3 });

    expect(
      (await call("PATCH", `${base}/${account.id}`, { sort_order: -1 })).status,
    ).toBe(400);
  });

  it("closes accounts, sets their limit and can leave them out of reports", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}/accounts`;
    const create = (body: object) => ok<Entity>(call("POST", base, body), 201);
    const old = await create({
      name: "Old",
      currency: "USD",
      starting_balance: 100,
      closed: true,
      min_balance: 0,
    });
    const main = await create({
      name: "Main",
      currency: "USD",
      starting_balance: 40,
    });
    expect(old).toMatchObject({ closed: true, min_balance: 0 });
    expect(main).toMatchObject({ closed: false, min_balance: null });
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2026-01-05",
        amount: -30,
        account: "Old",
        vendor: "Shop",
        category: "Food",
      }),
      201,
    );

    const report = (type: string, query?: Record<string, string>) =>
      ok<{ netWorth: number; totalExpenses: number }>(
        call("GET", `/ledgers/${ledger.id}/reports/${type}`, undefined, query),
      );
    const without = { include_closed: "false" };
    expect((await report("net-worth")).netWorth).toBe(110);
    expect((await report("net-worth", without)).netWorth).toBe(40);
    expect((await report("income-expense")).totalExpenses).toBe(30);
    expect((await report("income-expense", without)).totalExpenses).toBe(0);

    const bulk = await ok<{ updated: number; unchanged: number }>(
      call("PATCH", base, {
        updates: [
          { id: main.id, min_balance: 250 },
          { id: old.id, closed: true, min_balance: 0 },
        ],
      }),
    );
    expect(bulk).toMatchObject({ updated: 1, unchanged: 1 });
    expect(
      await ok<Entity>(
        call("PATCH", `${base}/${old.id}`, {
          closed: false,
          min_balance: null,
        }),
      ),
    ).toMatchObject({ closed: false, min_balance: null });
    expect(await ok<Entity>(call("GET", `${base}/${main.id}`))).toMatchObject({
      min_balance: 250,
    });
    expect(
      (await call("PATCH", `${base}/${main.id}`, { min_balance: "low" }))
        .status,
    ).toBe(400);
  });

  it("keeps vendors and accounts apart", async () => {
    const ledger = await createLedger();
    await ok(
      call("POST", `/ledgers/${ledger.id}/accounts`, {
        name: "Bank",
        currency: "USD",
      }),
      201,
    );
    const vendor = await ok<Entity>(
      call("POST", `/ledgers/${ledger.id}/vendors`, { name: "Cafe" }),
      201,
    );
    const list = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/vendors`),
    );
    expect(list.data.map((v) => v.name)).toEqual(["Cafe"]);
    const all = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/vendors`, undefined, {
        include_accounts: "true",
      }),
    );
    expect(all.data).toHaveLength(2);
    await ok(
      call("PATCH", `/ledgers/${ledger.id}/vendors/${vendor.id}`, {
        name: "Coffee",
      }),
    );
    expect(
      (await call("DELETE", `/ledgers/${ledger.id}/vendors/${vendor.id}`))
        .status,
    ).toBe(204);
  });

  it("renames categories and sub-categories through to transactions", async () => {
    const ledger = await createLedger();
    const category = await ok<Entity>(
      call("POST", `/ledgers/${ledger.id}/categories`, {
        name: "Food",
        sub_categories: ["Takeaway"],
      }),
      201,
    );
    expect(category.sub_categories).toHaveLength(1);
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2020-02-01",
        amount: -12,
        account: "Wallet",
        vendor: "Noodles",
        category: "Food",
        sub_category: "Takeaway",
      }),
      201,
    );
    const subs = category.sub_categories as Entity[];
    await ok(
      call(
        "PATCH",
        `/ledgers/${ledger.id}/categories/${category.id}/sub-categories/${subs[0].id}`,
        {
          name: "Delivery",
        },
      ),
    );
    await ok(
      call("PATCH", `/ledgers/${ledger.id}/categories/${category.id}`, {
        name: "Meals",
      }),
    );
    const txs = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`),
    );
    expect(txs.data[0]).toMatchObject({
      category: "Meals",
      sub_category: "Delivery",
    });
  });

  it("rejects renames to a name the ledger already uses with 409", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}`;
    const checking = await ok<Entity>(
      call("POST", `${base}/accounts`, { name: "Checking", currency: "USD" }),
      201,
    );
    await ok(
      call("POST", `${base}/accounts`, { name: "Savings", currency: "USD" }),
      201,
    );
    const cafe = await ok<Entity>(
      call("POST", `${base}/vendors`, { name: "Cafe" }),
      201,
    );
    await ok(call("POST", `${base}/vendors`, { name: "Bar" }), 201);
    const food = await ok<Entity>(
      call("POST", `${base}/categories`, {
        name: "Food",
        sub_categories: ["Bread", "Cheese"],
      }),
      201,
    );
    await ok(call("POST", `${base}/categories`, { name: "Rent" }), 201);
    const bread = (food.sub_categories as Entity[]).find(
      (sub) => sub.name === "Bread",
    )!;

    const renames: [string, string][] = [
      [`${base}/vendors/${cafe.id}`, "Bar"],
      // Vendors and accounts share one set of names.
      [`${base}/vendors/${cafe.id}`, "Checking"],
      [`${base}/accounts/${checking.id}`, "Savings"],
      [`${base}/categories/${food.id}`, "Rent"],
      [`${base}/categories/${food.id}/sub-categories/${bread.id}`, "Cheese"],
    ];
    for (const [path, name] of renames) {
      const response = await call("PATCH", path, { name });
      expect({ path, name, status: response.status }).toEqual({
        path,
        name,
        status: 409,
      });
    }
    expect(
      (await call("PATCH", `${base}/vendors/missing`, { name: "X" })).status,
    ).toBe(404);
  });

  it("accepts a recurring transaction that starts in the past, as the app does", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}`;
    const created = await ok<{ date: string }>(
      call("POST", `${base}/scheduled-transactions`, {
        date: "2020-01-15",
        amount: -25,
        account: "Wallet",
        vendor: "Gym",
        category: "Health",
        frequency: "Monthly",
      }),
      201,
    );
    expect(created.date.slice(0, 10)).toBe("2020-01-15");
  });

  it("keeps single_sided on a recurring transaction, and omits it otherwise", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}`;
    const body = {
      date: "2030-01-15",
      amount: -25,
      account: "Wallet",
      vendor: "Broker",
      category: "Investments",
      frequency: "Monthly",
    };
    const normal = await ok<{ single_sided?: boolean }>(
      call("POST", `${base}/scheduled-transactions`, {
        ...body,
        single_sided: true,
      }),
      201,
    );
    expect(normal.single_sided).toBe(true);
    const plain = await ok<{ single_sided?: boolean }>(
      call("POST", `${base}/scheduled-transactions`, body),
      201,
    );
    expect(plain.single_sided).toBeUndefined();
  });

  it("sets and removes a recurring transaction's end date", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}`;
    const created = await ok<{ id: string; end_date?: string | null }>(
      call("POST", `${base}/scheduled-transactions`, {
        date: "2030-01-15",
        amount: -25,
        account: "Wallet",
        vendor: "Gym",
        category: "Health",
        frequency: "Monthly",
        end_date: "2030-04-15",
      }),
      201,
    );
    expect(created.end_date?.slice(0, 10)).toBe("2030-04-15");
    const cleared = await ok<{ end_date?: string | null }>(
      call("PATCH", `${base}/scheduled-transactions/${created.id}`, {
        end_date: null,
      }),
    );
    expect(cleared.end_date ?? null).toBeNull();
  });

  it("reports the account balance after each transaction", async () => {
    const ledger = await createLedger("USD");
    const base = `/ledgers/${ledger.id}`;
    await ok(
      call("POST", `${base}/accounts`, {
        name: "Checking",
        currency: "USD",
        starting_balance: 1000,
      }),
      201,
    );
    const first = await ok<{ id: string; balance_after: number }>(
      call("POST", `${base}/transactions`, {
        date: "2020-01-05",
        amount: -250,
        account: "Checking",
        vendor: "Grocer",
        category: "Food",
      }),
      201,
    );
    expect(first.balance_after).toBe(750);
    const second = await ok<{ id: string; balance_after: number }>(
      call("POST", `${base}/transactions`, {
        date: "2020-02-05",
        amount: 100,
        account: "Checking",
        vendor: "Refund",
        category: "Food",
      }),
      201,
    );
    expect(second.balance_after).toBe(850);

    // A filtered page still shows the balance from the whole ledger.
    const page = await ok<{ data: { id: string; balance_after: number }[] }>(
      call("GET", `${base}/transactions`, undefined, { vendor: "Refund" }),
    );
    expect(page.data.map((t) => t.balance_after)).toEqual([850]);
    const fetched = await ok<{ balance_after: number }>(
      call("GET", `${base}/transactions/${first.id}`),
    );
    expect(fetched.balance_after).toBe(750);
    const patched = await ok<{ balance_after: number }>(
      call("PATCH", `${base}/transactions/${first.id}`, { amount: -300 }),
    );
    expect(patched.balance_after).toBe(700);
  });

  it("suggests budgets from past spending without changing anything", async () => {
    const ledger = await createLedger("EUR");
    const base = `/ledgers/${ledger.id}`;
    const today = new Date();
    const monthsAgo = (months: number, day: number) =>
      new Date(today.getFullYear(), today.getMonth() - months, day, 12)
        .toISOString()
        .slice(0, 10);
    // A phone bill every month, and one handset bought in a single month.
    for (const months of [1, 2, 3]) {
      await ok(
        call("POST", `${base}/transactions`, {
          date: monthsAgo(months, 8),
          amount: -70,
          account: "Wallet",
          vendor: "Phone Co",
          category: "Bills",
          sub_category: "Mobile Phone",
        }),
        201,
      );
    }
    await ok(
      call("POST", `${base}/transactions`, {
        date: monthsAgo(2, 15),
        amount: -800,
        account: "Wallet",
        vendor: "Phone Co",
        category: "Bills",
        sub_category: "Mobile Phone",
      }),
      201,
    );

    const result = await ok<{
      period: string;
      currency: string;
      data: {
        category: string;
        sub_category: string | null;
        suggested_amount: number;
        typical_monthly_spend: number;
        average_monthly_spend: number;
      }[];
    }>(call("GET", `${base}/budgets/suggestions`, undefined, { period: "3" }));
    expect(result.period).toBe("3");
    expect(result.currency).toBe("EUR");
    const phone = result.data.find((s) => s.sub_category === "Mobile Phone")!;
    expect(phone.suggested_amount).toBe(70); // the handset does not set it
    expect(phone.average_monthly_spend).toBeGreaterThan(100);
    expect(
      (await ok<{ data: unknown[] }>(call("GET", `${base}/budgets`))).data,
    ).toHaveLength(0);

    // Once a monthly budget runs for it, it is no longer suggested.
    await ok(
      call("POST", `${base}/budgets`, {
        category: "Bills",
        sub_category: "Mobile Phone",
        target_amount: 70,
      }),
      201,
    );
    const after = await ok<{ data: { sub_category: string | null }[] }>(
      call("GET", `${base}/budgets/suggestions`, undefined, { period: "3" }),
    );
    expect(after.data.some((s) => s.sub_category === "Mobile Phone")).toBe(
      false,
    );

    const bad = await call("GET", `${base}/budgets/suggestions`, undefined, {
      period: "2",
    });
    expect(bad.status).toBe(400);
  });

  it("suggests recurring transactions found in the history", async () => {
    const ledger = await createLedger("EUR");
    const base = `/ledgers/${ledger.id}`;
    const today = new Date();
    for (const months of [1, 2, 3, 4]) {
      await ok(
        call("POST", `${base}/transactions`, {
          date: new Date(today.getFullYear(), today.getMonth() - months, 12, 12)
            .toISOString()
            .slice(0, 10),
          amount: -9.99,
          account: "Wallet",
          vendor: "Streamly",
          category: "Entertainment",
        }),
        201,
      );
    }
    const result = await ok<{
      data: { vendor: string; frequency: string; amount: number }[];
    }>(call("GET", `${base}/scheduled-transactions/suggestions`));
    expect(result.data).toEqual([
      expect.objectContaining({
        vendor: "Streamly",
        frequency: "Monthly",
        amount: -9.99,
      }),
    ]);
    expect(
      (
        await ok<{ data: unknown[] }>(
          call("GET", `${base}/scheduled-transactions`),
        )
      ).data,
    ).toHaveLength(0);
  });

  it("suggests a repeating transfer once, from the account it leaves", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}`;
    for (const name of ["Wallet", "Savings"])
      await ok(
        call("POST", `${base}/accounts`, { name, currency: "EUR" }),
        201,
      );
    const now = new Date();
    for (let monthsAgo = 1; monthsAgo <= 4; monthsAgo++)
      await ok(
        call("POST", `${base}/transactions`, {
          date: new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 5),
          )
            .toISOString()
            .slice(0, 10),
          amount: -50,
          account: "Wallet",
          vendor: "Savings",
          category: "Transfer",
        }),
        201,
      );
    const { data } = await ok<{ data: unknown[] }>(
      call("GET", `${base}/scheduled-transactions/suggestions`),
    );
    expect(data).toEqual([
      expect.objectContaining({
        account: "Wallet",
        vendor: "Savings",
        amount: -50,
      }),
    ]);
  });

  it("deletes a vendor or category without touching another ledger that uses the same names", async () => {
    const home = await createLedger();
    const other = await createLedger();
    for (const ledger of [home, other]) {
      const base = `/ledgers/${ledger.id}`;
      await ok(
        call("POST", `${base}/transactions`, {
          date: "2020-03-01",
          amount: -30,
          account: "Wallet",
          vendor: "Gym",
          category: "Health",
        }),
        201,
      );
      await ok(
        call("POST", `${base}/scheduled-transactions`, {
          date: "2030-01-01",
          amount: -30,
          account: "Wallet",
          vendor: "Gym",
          category: "Health",
          frequency: "Monthly",
        }),
        201,
      );
      await ok(
        call("POST", `${base}/budgets`, {
          budget_scope: "vendor",
          scope_name: "Gym",
          target_amount: 50,
        }),
        201,
      );
      await ok(
        call("POST", `${base}/budgets`, {
          category: "Health",
          target_amount: 80,
        }),
        201,
      );
    }
    const homeBase = `/ledgers/${home.id}`;
    const vendors = await ok<{ data: Entity[] }>(
      call("GET", `${homeBase}/vendors`),
    );
    const categories = await ok<{ data: Entity[] }>(
      call("GET", `${homeBase}/categories`),
    );
    const gym = vendors.data.find((vendor) => vendor.name === "Gym")!;
    const health = categories.data.find((cat) => cat.name === "Health")!;

    expect((await call("DELETE", `${homeBase}/vendors/${gym.id}`)).status).toBe(
      204,
    );
    expect(
      (await call("DELETE", `${homeBase}/categories/${health.id}`)).status,
    ).toBe(204);

    const countIn = async (ledgerId: string, resource: string) =>
      (
        await ok<{ data: Entity[] }>(
          call("GET", `/ledgers/${ledgerId}/${resource}`),
        )
      ).data.length;
    expect(await countIn(home.id, "scheduled-transactions")).toBe(0);
    expect(await countIn(home.id, "budgets")).toBe(0);
    expect(await countIn(home.id, "transactions")).toBe(1);
    expect(await countIn(other.id, "scheduled-transactions")).toBe(1);
    expect(await countIn(other.id, "budgets")).toBe(2);
  });
});

describe("transactions", () => {
  beforeEach(clearAll);

  it("reports has_attachment and deletes the bill with its transaction", async () => {
    const ledger = await createLedger();
    const create = () =>
      ok<Entity>(
        call("POST", `/ledgers/${ledger.id}/transactions`, {
          date: "2020-05-01",
          amount: -12,
          account: "Bank",
          vendor: "Bakery",
          category: "Food",
        }),
        201,
      );
    const withBill = await create();
    const without = await create();
    await dataProvider.saveAttachment({
      transaction_id: withBill.id,
      file_name: "bill.pdf",
      mime_type: "application/pdf",
      size_bytes: 3,
      original_size_bytes: 3,
      sha256: "abc",
      data: new Uint8Array([1, 2, 3]).buffer,
    });

    const list = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`),
    );
    const flags = Object.fromEntries(
      list.data.map((t) => [t.id, t.has_attachment]),
    );
    expect(flags).toEqual({ [withBill.id]: true, [without.id]: false });
    const one = await ok<Entity>(
      call("GET", `/ledgers/${ledger.id}/transactions/${withBill.id}`),
    );
    expect(one.has_attachment).toBe(true);
    // No file data in API responses.
    expect(JSON.stringify(one)).not.toContain("sha256");

    await ok(
      call("DELETE", `/ledgers/${ledger.id}/transactions/${withBill.id}`),
      204,
    );
    expect(await dataProvider.getAttachment(withBill.id)).toBeUndefined();
    expect(
      (await call("GET", `/ledgers/${ledger.id}/transactions/${withBill.id}`))
        .status,
    ).toBe(404);
  });

  it("filters, paginates and validates", async () => {
    const ledger = await createLedger();
    const bulk = Array.from({ length: 5 }, (_, i) => ({
      date: `2020-03-0${i + 1}`,
      amount: i % 2 === 0 ? -10 * (i + 1) : 100,
      account: "Bank",
      vendor: i % 2 === 0 ? "Shop" : "Employer",
      category: i % 2 === 0 ? "Shopping" : "Salary",
    }));
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions/bulk`, {
        transactions: bulk,
      }),
      201,
    );

    const page = await ok<{ data: Entity[]; total: number }>(
      call("GET", `/ledgers/${ledger.id}/transactions`, undefined, {
        limit: "2",
        offset: "1",
      }),
    );
    expect(page.total).toBe(5);
    expect(page.data).toHaveLength(2);

    const income = await ok<{ total: number }>(
      call("GET", `/ledgers/${ledger.id}/transactions`, undefined, {
        type: "income",
        from: "2020-03-01",
      }),
    );
    expect(income.total).toBe(2);
    expect(
      (
        await call("GET", `/ledgers/${ledger.id}/transactions`, undefined, {
          min_amount: "abc",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call("POST", `/ledgers/${ledger.id}/transactions`, {
          date: "nope",
          amount: 1,
        })
      ).status,
    ).toBe(400);
  });

  it("updates and deletes, scoped to the ledger", async () => {
    const a = await createLedger();
    const b = await createLedger();
    const tx = await ok<Entity>(
      call("POST", `/ledgers/${a.id}/transactions`, {
        date: "2020-04-01",
        amount: -5,
        account: "Bank",
        vendor: "Kiosk",
        category: "Misc",
      }),
      201,
    );
    expect(
      (await call("GET", `/ledgers/${b.id}/transactions/${tx.id}`)).status,
    ).toBe(404);
    const patched = await ok<Entity>(
      call("PATCH", `/ledgers/${a.id}/transactions/${tx.id}`, {
        amount: -7,
        category: "Snacks",
      }),
    );
    expect(patched).toMatchObject({ amount: -7, category: "Snacks" });
    const cats = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${a.id}/categories`),
    );
    expect(cats.data.map((c) => c.name)).toContain("Snacks");
    expect(
      (await call("DELETE", `/ledgers/${a.id}/transactions/${tx.id}`)).status,
    ).toBe(204);
  });

  it("creates and removes linked transfers", async () => {
    const ledger = await createLedger();
    for (const name of ["Checking", "Savings"]) {
      await ok(
        call("POST", `/ledgers/${ledger.id}/accounts`, {
          name,
          currency: "USD",
        }),
        201,
      );
    }
    const transfer = await ok<{
      transfer_id: string;
      outgoing: Entity;
      incoming: Entity;
    }>(
      call("POST", `/ledgers/${ledger.id}/transactions/transfer`, {
        from_account: "Checking",
        to_account: "Savings",
        amount: 200,
        date: "2020-05-01",
      }),
      201,
    );
    expect(transfer.outgoing.amount).toBe(-200);
    expect(transfer.incoming.amount).toBe(200);
    expect(transfer.transfer_id).toBeTruthy();
    expect(
      (
        await call("POST", `/ledgers/${ledger.id}/transactions/transfer`, {
          from_account: "Checking",
          to_account: "Checking",
          amount: 1,
          date: "2020-05-01",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call(
          "DELETE",
          `/ledgers/${ledger.id}/transactions/transfer/${transfer.transfer_id}`,
        )
      ).status,
    ).toBe(204);
    expect(
      (
        await ok<{ total: number }>(
          call("GET", `/ledgers/${ledger.id}/transactions`),
        )
      ).total,
    ).toBe(0);
  });

  it("only deletes a transfer from the ledger that owns it", async () => {
    const ledger = await createLedger();
    const otherLedger = await createLedger();
    for (const name of ["Checking", "Savings"]) {
      await ok(
        call("POST", `/ledgers/${ledger.id}/accounts`, {
          name,
          currency: "USD",
        }),
        201,
      );
    }
    const transfer = await ok<{ transfer_id: string }>(
      call("POST", `/ledgers/${ledger.id}/transactions/transfer`, {
        from_account: "Checking",
        to_account: "Savings",
        amount: 50,
        date: "2020-05-01",
      }),
      201,
    );

    expect(
      (
        await call(
          "DELETE",
          `/ledgers/${otherLedger.id}/transactions/transfer/${transfer.transfer_id}`,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await call(
          "DELETE",
          `/ledgers/${ledger.id}/transactions/transfer/no-such-transfer`,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await ok<{ total: number }>(
          call("GET", `/ledgers/${ledger.id}/transactions`),
        )
      ).total,
    ).toBe(2);
  });
});

describe("search interpretation", () => {
  beforeEach(clearAll);

  interface Interpretation {
    query: string;
    filters: {
      combine: string;
      date_range: { from: string | null; to: string | null } | null;
      min_amount: number | null;
      max_amount: number | null;
      type: string | null;
      accounts: string[];
      categories: string[];
      vendors: string[];
      text: string;
      corrections: { kind: string; typed: string; name: string }[];
      limit: number | null;
      sort: string | null;
    };
    params: Record<string, string | number>;
    unmapped: { filter: string; reason: string }[];
  }

  const setup = async () => {
    const ledger = await createLedger();
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2026-10-05",
        amount: -12,
        account: "Joint Checking",
        vendor: "Starbucks",
        category: "Groceries",
      }),
      201,
    );
    const interpret = (q: string, extra: Record<string, string> = {}) =>
      ok<Interpretation>(
        call("GET", `/ledgers/${ledger.id}/search/interpret`, undefined, {
          q,
          today: "2026-11-08",
          ...extra,
        }),
      );
    return { ledger, interpret };
  };

  it("reads comparison signs as amounts", async () => {
    const { interpret } = await setup();
    expect((await interpret("=801,50")).filters).toMatchObject({
      min_amount: 801.5,
      max_amount: 801.5,
      text: "",
    });
    expect((await interpret(">=100 <=200")).filters).toMatchObject({
      min_amount: 100,
      max_amount: 200,
    });
  });

  it("reads a phrase like the search box: typos, plurals, dates and amounts", async () => {
    const { interpret } = await setup();
    const body = await interpret(
      "between 2025 jul and sep starbuks over 100 grocery",
    );

    expect(body.filters).toMatchObject({
      combine: "all",
      date_range: { from: "2025-07-01", to: "2025-09-30" },
      min_amount: 100,
      max_amount: null,
      vendors: ["Starbucks"],
      categories: ["Groceries"],
      text: "",
    });
    expect(body.filters.corrections).toEqual(
      expect.arrayContaining([
        { kind: "vendor", typed: "starbuks", name: "Starbucks" },
        { kind: "category", typed: "grocery", name: "Groceries" },
      ]),
    );
  });

  it("gives the matching transactions query, converting amounts to signed ones", async () => {
    const { ledger, interpret } = await setup();
    const body = await interpret(
      "expenses over 20 at starbuks 2 weeks from today",
    );

    expect(body.params).toEqual({
      from: "2026-11-08",
      to: "2026-11-22",
      vendor: "Starbucks",
      type: "expense",
      max_amount: -20,
    });
    expect(body.unmapped).toEqual([]);

    // Feeding the params back into the list endpoint is accepted.
    const list = await ok<{ total: number }>(
      call(
        "GET",
        `/ledgers/${ledger.id}/transactions`,
        undefined,
        Object.fromEntries(
          Object.entries(body.params).map(([k, v]) => [k, String(v)]),
        ),
      ),
    );
    expect(list.total).toBe(0);
  });

  it("says what the transactions endpoint cannot express", async () => {
    const { interpret } = await setup();
    const sizeOnly = await interpret("over 50");
    expect(sizeOnly.params).toEqual({});
    expect(sizeOnly.unmapped.map((u) => u.filter)).toEqual(["amount"]);

    const top = await interpret("top 5 groceries");
    expect(top.unmapped.map((u) => u.filter)).toContain("limit");
  });

  it("reads 'the largest expense' as one, and says it cannot be expressed", async () => {
    const { interpret } = await setup();
    const body = await interpret(
      "show me the largest expense coming up in next 2 weeks",
    );
    expect(body.filters).toMatchObject({
      type: "expense",
      limit: 1,
      sort: "largest",
      date_range: { from: "2026-11-08", to: "2026-11-22" },
      text: "",
    });
    expect(body.params).toMatchObject({
      type: "expense",
      from: "2026-11-08",
      to: "2026-11-22",
    });
    expect(body.unmapped.map((u) => u.filter)).toContain("limit");
  });

  it("can switch typo matching off", async () => {
    const { interpret } = await setup();
    const exact = await interpret("starbuks", { typos: "false" });
    expect(exact.filters.vendors).toEqual([]);
    expect(exact.filters.text).toBe("starbuks");
  });

  it("reads phrases in the other app languages", async () => {
    const { ledger } = await setup();
    const res = await call(
      "GET",
      `/ledgers/${ledger.id}/search/interpret`,
      undefined,
      { q: "gastos el mes pasado", today: "2026-06-17" },
    );
    expect(res.body).toMatchObject({
      filters: { type: "expense", text: "" },
    });
  });

  it("changes nothing and rejects bad input", async () => {
    const { ledger } = await setup();
    const path = `/ledgers/${ledger.id}/search/interpret`;
    expect((await call("GET", path)).status).toBe(400);
    expect((await call("GET", path, undefined, { q: "   " })).status).toBe(400);
    expect(
      (await call("GET", path, undefined, { q: "x", today: "soon" })).status,
    ).toBe(400);
    expect(
      (
        await call("GET", "/ledgers/nope/search/interpret", undefined, {
          q: "x",
        })
      ).status,
    ).toBe(404);
    expect((await call("POST", path, {})).status).toBe(405);
  });
});

describe("scheduled transactions", () => {
  beforeEach(clearAll);

  it("manages recurring transactions", async () => {
    const ledger = await createLedger("EUR");
    const base = `/ledgers/${ledger.id}/scheduled-transactions`;
    const created = await ok<Entity>(
      call("POST", base, {
        date: "2030-01-01",
        amount: -900,
        account: "Bank",
        vendor: "Landlord",
        category: "Rent",
        frequency: "1m",
      }),
      201,
    );
    expect(created.currency).toBe("EUR");
    expect(
      (await call("POST", base, { ...created, frequency: "often" })).status,
    ).toBe(400);

    const patched = await ok<Entity>(
      call("PATCH", `${base}/${created.id}`, { amount: -950 }),
    );
    expect(patched.amount).toBe(-950);
    const skipped = await ok<{ ignored_dates: string[] }>(
      call("POST", `${base}/${created.id}/skip`, { date: "2030-02-01" }),
    );
    expect(skipped.ignored_dates).toEqual(["2030-02-01"]);

    const cats = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/categories`),
    );
    expect(cats.data.map((c) => c.name)).toContain("Rent");

    const other = await createLedger();
    expect(
      (
        await call(
          "GET",
          `/ledgers/${other.id}/scheduled-transactions/${created.id}`,
        )
      ).status,
    ).toBe(404);
    expect((await call("DELETE", `${base}/${created.id}`)).status).toBe(204);
    expect((await ok<{ data: unknown[] }>(call("GET", base))).data).toEqual([]);
  });

  const schedule = (base: string, extra: Record<string, unknown> = {}) =>
    ok<Entity & { next_date: string | null }>(
      call("POST", `${base}/scheduled-transactions`, {
        date: "2090-01-31",
        amount: -950,
        account: "Bank",
        vendor: "Landlord",
        category: "Rent",
        frequency: "Monthly",
        ...extra,
      }),
      201,
    );

  it("skips the next date when none is given, and only real dates", async () => {
    const base = `/ledgers/${(await createLedger()).id}`;
    const made = await schedule(base);
    expect(made.next_date).toBe("2090-01-31");
    const skip = `${base}/scheduled-transactions/${made.id}/skip`;

    const skipped = await ok<{ next_date: string; ignored_dates: string[] }>(
      call("POST", skip),
    );
    expect(skipped.ignored_dates).toEqual(["2090-01-31"]);
    expect(skipped.next_date).toBe("2090-02-28");

    const wrong = await call("POST", skip, { date: "2090-02-27" });
    expect(wrong.status).toBe(400);
    expect(JSON.stringify(wrong.body)).toContain("2090-02-28");

    const once = await schedule(base, { frequency: "One-time" });
    expect(
      (await call("POST", `${base}/scheduled-transactions/${once.id}/skip`))
        .status,
    ).toBe(400);
  });

  it("names the day a schedule repeats on", async () => {
    const base = `/ledgers/${(await createLedger()).id}`;
    const made = await schedule(base, { repeat_on: "last-weekday" });
    // 31 January 2090 is a Tuesday, 28 February too, 31 March a Friday.
    expect(made).toMatchObject({
      repeat_on: "last-weekday",
      next_date: "2090-01-31",
    });
    const url = `${base}/scheduled-transactions/${made.id}`;
    const patch = (body: Record<string, unknown>) =>
      ok<Record<string, unknown>>(call("PATCH", url, body));
    // The date moves to the first day the rule allows.
    expect(await patch({ repeat_on: "first-monday" })).toMatchObject({
      date: "2090-02-06T12:00:00",
      next_date: "2090-02-06",
    });
    expect(await patch({ repeat_on: "31" })).toMatchObject({
      next_date: "2090-02-28",
    });
    // A new date takes its own day along; the old one does not linger.
    expect(await patch({ date: "2090-03-10" })).toMatchObject({
      repeat_on: "10",
      next_date: "2090-03-10",
    });
    // 1 April 2090 is a Saturday, so it is paid on Friday 31 March.
    expect(
      await patch({ date: "2090-04-01", weekend_rule: "before" }),
    ).toMatchObject({ weekend_rule: "before", next_date: "2090-03-31" });
    expect(await patch({ frequency: "2w" })).toMatchObject({
      repeat_on: null,
      weekend_rule: null,
    });

    for (const body of [
      { repeat_on: "fifth-monday" },
      { repeat_on: "32" },
      { weekend_rule: "never" },
      { repeat_on: "last-day" }, // It repeats in weeks now.
    ])
      expect((await call("PATCH", url, body)).status).toBe(400);
  });

  it("refuses a weekend rule on a named day instead of dropping it", async () => {
    const base = `/ledgers/${(await createLedger()).id}`;
    const made = await schedule(base, { repeat_on: "last-weekday" });
    const url = `${base}/scheduled-transactions/${made.id}`;
    for (const body of [
      { weekend_rule: "before" },
      { repeat_on: "first-monday", weekend_rule: "after" },
    ]) {
      const refused = await call("PATCH", url, body);
      expect(refused.status).toBe(400);
      expect(JSON.stringify(refused.body)).toContain("weekend_rule");
    }
    const { id: _id, next_date: _next, created_at: _at, ...copy } = made;
    expect(
      (
        await call("POST", `${base}/scheduled-transactions`, {
          ...copy,
          weekend_rule: "before",
        })
      ).status,
    ).toBe(400);

    // Leaving the named day in the same request is fine, and so is naming a
    // day later: the weekend rule then goes.
    expect(
      await ok(call("PATCH", url, { repeat_on: "31", weekend_rule: "before" })),
    ).toMatchObject({ repeat_on: "31", weekend_rule: "before" });
    expect(
      await ok(call("PATCH", url, { repeat_on: "last-weekday" })),
    ).toMatchObject({ repeat_on: "last-weekday", weekend_rule: null });
    expect(
      await ok(call("PATCH", url, { repeat_on: null, weekend_rule: "after" })),
    ).toMatchObject({ weekend_rule: "after" });
  });

  it("answers missed payments, one day or all", async () => {
    const ledger = await createLedger("EUR");
    const base = `/ledgers/${ledger.id}`;
    const made = await schedule(base);
    await db.scheduled_transactions.update(made.id, {
      missed_dates: ["2089-11-30T12:00:00", "2089-12-31T12:00:00"],
    });
    const url = `${base}/scheduled-transactions/${made.id}/missed`;
    expect((await call("POST", url, { action: "later" })).status).toBe(400);
    const wrong = await call("POST", url, {
      action: "add",
      date: "2089-10-31",
    });
    expect(wrong.status).toBe(400);
    expect(JSON.stringify(wrong.body)).toContain("2089-11-30, 2089-12-31");

    const one = await ok<{ settled: number; schedule: Entity }>(
      call("POST", url, { action: "add", date: "2089-12-31" }),
    );
    expect(one).toMatchObject({
      settled: 1,
      schedule: { missed_dates: ["2089-11-30T12:00:00"] },
    });
    await ok(call("POST", url, { action: "skip" }));
    const entries = await db.transactions.toArray();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      date: "2089-12-31T12:00:00",
      recurrence_id: made.id,
      amount: -950,
    });
    expect(await ok(call("POST", url, { action: "add" }))).toMatchObject({
      settled: 0,
    });
  });

  it("does not add a missed payment that is already recorded", async () => {
    const ledger = await createLedger("EUR");
    const base = `/ledgers/${ledger.id}`;
    const made = await schedule(base);
    await db.scheduled_transactions.update(made.id, {
      missed_dates: [
        "2089-10-31T12:00:00",
        "2089-11-30T12:00:00",
        "2089-12-31T12:00:00",
      ],
    });
    const entry = {
      user_id: ledger.id,
      account: "Bank",
      vendor: "Landlord",
      category: "Rent",
      amount: -950,
      currency: "EUR",
      created_at: "2089-12-31T12:00:00.000Z",
    };
    await db.transactions.bulkAdd([
      // Typed in by hand.
      { ...entry, id: "hand", date: "2089-11-30T12:00:00" },
      // Posted on another device, and its amount corrected there.
      {
        ...entry,
        id: "synced",
        date: "2089-12-31T12:00:00",
        amount: -975,
        recurrence_id: made.id,
      },
    ]);
    expect(
      await ok(
        call("POST", `${base}/scheduled-transactions/${made.id}/missed`, {
          action: "add",
        }),
      ),
    ).toMatchObject({ settled: 3, schedule: { missed_dates: [] } });
    const days = (await db.transactions.toArray()).map((t) => t.date).sort();
    expect(days).toEqual([
      "2089-10-31T12:00:00",
      "2089-11-30T12:00:00",
      "2089-12-31T12:00:00",
    ]);
  });

  it("skips and deletes both sides of a transfer kept as two schedules", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}`;
    const out = await schedule(base);
    const back = await schedule(base, { amount: 950 });
    await db.scheduled_transactions.bulkUpdate(
      [out, back].map(({ id }) => ({ key: id, changes: { transfer_id: "t" } })),
    );
    await ok(call("POST", `${base}/scheduled-transactions/${out.id}/skip`));
    expect(
      (await db.scheduled_transactions.get(back.id))?.ignored_dates,
    ).toEqual(["2090-01-31"]);
    await call("DELETE", `${base}/scheduled-transactions/${out.id}`);
    expect(await db.scheduled_transactions.count()).toBe(0);
  });

  it("deletes a transaction with its series only when asked", async () => {
    const base = `/ledgers/${(await createLedger()).id}`;
    const add = (extra = {}) =>
      ok<Entity>(
        call("POST", `${base}/transactions`, {
          date: "2026-01-05",
          amount: -20,
          account: "Bank",
          vendor: "Gym",
          category: "Fun",
          ...extra,
        }),
        201,
      );
    const plain = await add();
    expect(
      (
        await call("DELETE", `${base}/transactions/${plain.id}`, undefined, {
          series: "true",
        })
      ).status,
    ).toBe(400);
    expect(await db.transactions.get(plain.id)).toBeTruthy();

    const first = await add({ recurrence_frequency: "Monthly" });
    const second = await add({ recurrence_frequency: "Monthly" });
    await call("DELETE", `${base}/transactions/${first.id}`);
    expect(await db.scheduled_transactions.count()).toBe(2);
    const gone = await call(
      "DELETE",
      `${base}/transactions/${second.id}`,
      undefined,
      { series: "true" },
    );
    expect(gone.status).toBe(204);
    expect(await db.scheduled_transactions.count()).toBe(1);
    expect(await db.transactions.count()).toBe(1);
  });
});

describe("budgets", () => {
  beforeEach(clearAll);

  it("creates a category budget with computed spending", async () => {
    const ledger = await createLedger();
    const month = formatDateToYYYYMMDD(new Date()).slice(0, 7);
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: `${month}-01`,
        amount: -40,
        account: "Bank",
        vendor: "Shop",
        category: "Food",
      }),
      201,
    );
    expect(
      (
        await call("POST", `/ledgers/${ledger.id}/budgets`, {
          category: "Nope",
          target_amount: 100,
        })
      ).status,
    ).toBe(400);
    const budget = await ok<Entity>(
      call("POST", `/ledgers/${ledger.id}/budgets`, {
        category: "Food",
        target_amount: 100,
      }),
      201,
    );
    expect(budget.spent_amount).toBe(40);
    const patched = await ok<Entity>(
      call("PATCH", `/ledgers/${ledger.id}/budgets/${budget.id}`, {
        target_amount: 30,
      }),
    );
    expect(patched.target_amount).toBe(30);
    expect(
      (await call("DELETE", `/ledgers/${ledger.id}/budgets/${budget.id}`))
        .status,
    ).toBe(204);
  });

  it("reports spent versus target for past periods and which were missed", async () => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}`;
    const now = new Date();
    // The 15th stays inside its month in any time zone.
    const dayInMonth = (monthsAgo: number) => {
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 15);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-15`;
    };
    // This month and three before it, against a target of 50.
    const spendByMonthsAgo = [30, 60, 50, 80];
    for (const [monthsAgo, amount] of spendByMonthsAgo.entries()) {
      await ok(
        call("POST", `${base}/transactions`, {
          date: dayInMonth(monthsAgo),
          amount: -amount,
          account: "Bank",
          vendor: "Shop",
          category: "Food",
        }),
        201,
      );
    }
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
    await ok(
      call("POST", `${base}/budgets`, {
        category: "Food",
        target_amount: 50,
        start_date: threeMonthsAgo.toISOString(),
      }),
      201,
    );
    await ok(
      call("POST", `${base}/budgets`, {
        category: "Food",
        target_amount: 10,
        frequency: "One-time",
      }),
      201,
    );

    interface HistoryResponse {
      periods_requested: number;
      data: {
        name: string;
        target_amount: number;
        periods: {
          period_start: string;
          spent: number;
          over_by: number;
          missed: boolean;
          in_progress: boolean;
        }[];
        summary: Record<string, number | null>;
      }[];
      skipped: { reason: string }[];
    }
    const history = await ok<HistoryResponse>(
      call("GET", `${base}/budgets/history`, undefined, { periods: "6" }),
    );
    expect(history.periods_requested).toBe(6);
    // The one-time budget is reported as skipped, not as a recurring one.
    expect(history.skipped).toHaveLength(1);
    expect(history.skipped[0].reason).toMatch(/one date range/);
    expect(history.data).toHaveLength(1);

    const [food] = history.data;
    expect(food.name).toBe("Food");
    // Only the four months since the budget started, oldest first.
    expect(food.periods.map((p) => p.spent)).toEqual([80, 50, 60, 30]);
    expect(food.periods.map((p) => p.missed)).toEqual([
      true,
      false,
      true,
      false,
    ]);
    expect(food.periods.map((p) => p.over_by)).toEqual([30, 0, 10, 0]);
    expect(food.periods.map((p) => p.in_progress)).toEqual([
      false,
      false,
      false,
      true,
    ]);
    // The month still running is not counted: 3 finished, 2 of them missed.
    expect(food.summary).toMatchObject({
      periods_counted: 3,
      periods_missed: 2,
      miss_rate_pct: 66.67,
      average_spent: 63.33,
      worst_overspend: 30,
    });
  });

  it("rejects a history window that is out of range or for an unknown ledger", async () => {
    const ledger = await createLedger();
    for (const periods of ["0", "25", "abc"]) {
      expect(
        (
          await call(
            "GET",
            `/ledgers/${ledger.id}/budgets/history`,
            undefined,
            {
              periods,
            },
          )
        ).status,
      ).toBe(400);
    }
    expect((await call("GET", "/ledgers/nope/budgets/history")).status).toBe(
      404,
    );
  });
});

describe("settings: currencies, languages, AI providers", () => {
  beforeEach(clearAll);

  it("manages currencies", async () => {
    await ok(
      call("POST", "/currencies", {
        code: "sek",
        name: "Swedish Krona",
        symbol: "kr",
        rate: 10.5,
      }),
      201,
    );
    expect(
      (
        await call("POST", "/currencies", {
          code: "SEK",
          name: "x",
          symbol: "x",
          rate: 1,
        })
      ).status,
    ).toBe(409);
    const patched = await ok<Entity>(
      call("PATCH", "/currencies/SEK", { rate: 11 }),
    );
    expect(patched.rate).toBe(11);
    await ok(call("PUT", "/currencies/base", { code: "EUR" }));
    expect((await call("DELETE", "/currencies/EUR")).status).toBe(409);
    expect((await call("DELETE", "/currencies/SEK")).status).toBe(204);
    expect((await call("GET", "/currencies/SEK")).status).toBe(404);
  });

  it("switches and extends languages", async () => {
    const state = await ok<{ available: { code: string }[] }>(
      call("GET", "/languages"),
    );
    expect(state.available.map((l) => l.code)).toContain("es");
    expect(
      (
        await ok<{ current: string }>(
          call("PUT", "/languages/current", { code: "es" }),
        )
      ).current,
    ).toBe("es");
    expect(
      (await call("PUT", "/languages/current", { code: "xx" })).status,
    ).toBe(404);
    expect(
      (
        await call("POST", "/languages/custom", {
          code: "en",
          name: "x",
          translations: {},
        })
      ).status,
    ).toBe(409);
    await ok(
      call("POST", "/languages/custom", {
        code: "fr",
        name: "Français",
        translations: { a: 1 },
      }),
      201,
    );
    expect((await call("DELETE", "/languages/custom/fr")).status).toBe(204);
    expect((await call("DELETE", "/languages/custom/es")).status).toBe(400);
  });

  it("never returns AI API keys", async () => {
    const provider = await ok<Entity>(
      call("POST", "/ai-providers", {
        name: "Mine",
        type: "OPENAI",
        baseUrl: "https://api.example.com/v1",
        api_key: "sk-secret",
        isDefault: true,
      }),
      201,
    );
    expect(provider.has_api_key).toBe(true);
    expect(provider.isDefault).toBe(true);
    const list = await call("GET", "/ai-providers");
    expect(JSON.stringify(list.body)).not.toContain("sk-secret");
    await ok(call("DELETE", `/ai-providers/${provider.id}/api-key`), 204).catch(
      () => undefined,
    );
    expect(
      (await ok<Entity>(call("GET", `/ai-providers/${provider.id}`)))
        .has_api_key,
    ).toBe(false);
  });
});

describe("backups", () => {
  beforeEach(clearAll);

  it("exports and restores, requiring explicit confirmation", async () => {
    const ledger = await createLedger();
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2020-06-01",
        amount: -9,
        account: "Bank",
        vendor: "Shop",
        category: "Misc",
      }),
      201,
    );
    const exported = await call("GET", "/backups/export");
    expect(exported.file?.filename).toMatch(
      /^vaultedmoney-backup-all-.*\.json$/,
    );
    const content = exported.file!.content;

    await dataProvider.clearAllData();
    expect(
      (await ok<{ data: unknown[] }>(call("GET", "/ledgers"))).data,
    ).toEqual([]);

    expect((await call("POST", "/backups/import", { content })).status).toBe(
      400,
    );
    const restored = await call("POST", "/backups/import", {
      content,
      confirm_replace: true,
      force: true,
    });
    expect(restored.status).toBe(200);
    expect(restored.reloadUi).toBe(true);
    expect(
      (
        await ok<{ total: number }>(
          call("GET", `/ledgers/${ledger.id}/transactions`),
        )
      ).total,
    ).toBe(1);
  });

  it("imports an app-made encrypted backup that carries attached bills", async () => {
    const ledger = await ok<{ id: string }>(
      call("POST", "/ledgers", { name: "Bills", currency: "EUR" }),
      201,
    );
    const tx = await ok<{ id: string }>(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2020-06-01",
        amount: -9,
        account: "Bank",
        vendor: "Shop",
        category: "Misc",
      }),
      201,
    );
    await dataProvider.saveAttachment({
      transaction_id: tx.id,
      file_name: "bill.webp",
      mime_type: "image/webp",
      size_bytes: 3,
      original_size_bytes: 3,
      sha256: "h",
      data: new Uint8Array([1, 2, 3]).buffer,
    });
    const { buildBackupFile } = await import("@/utils/backupUtils");
    const file = await buildBackupFile(dataProvider, { password: "pw" });
    await dataProvider.clearAllData();

    const restored = await call("POST", "/backups/import", {
      content: file.content,
      password: "pw",
      confirm_replace: true,
      force: true,
    });
    expect(restored.status).toBe(200);
    expect(restored.body).toMatchObject({
      attachments: { restored: 1, not_found: 0 },
    });
    expect(await dataProvider.getAttachment(tx.id)).toBeDefined();
  });

  it("exports and imports attached bills as a zip when asked", async () => {
    const ledger = await ok<{ id: string }>(
      call("POST", "/ledgers", { name: "Zip", currency: "EUR" }),
      201,
    );
    const tx = await ok<{ id: string }>(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2020-06-01",
        amount: -9,
        account: "Bank",
        vendor: "Shop",
        category: "Misc",
      }),
      201,
    );
    // Without the flag (or without bills) the backup stays JSON.
    const plain = await call("GET", "/backups/export", undefined, {
      include_attachments: "true",
    });
    expect(plain.file?.filename).toMatch(/\.json$/);
    await dataProvider.saveAttachment({
      transaction_id: tx.id,
      file_name: "bill.webp",
      mime_type: "image/webp",
      size_bytes: 3,
      original_size_bytes: 3,
      sha256: "h",
      data: new Uint8Array([4, 5, 6]).buffer,
    });
    expect((await call("GET", "/backups/export")).file?.filename).toMatch(
      /\.json$/,
    );

    const zip = await call("GET", "/backups/export", undefined, {
      include_attachments: "true",
    });
    expect(zip.file).toMatchObject({
      contentType: "application/zip",
      encoding: "base64",
    });
    expect(zip.file?.filename).toMatch(/\.zip$/);
    const locked = await call("POST", "/backups/export", {
      include_attachments: true,
      password: "pw",
    });
    expect(locked.file?.filename).toMatch(/\.lock$/);

    await dataProvider.clearAllData();
    const restored = await call("POST", "/backups/import", {
      content_base64: zip.file!.content,
      confirm_replace: true,
      force: true,
    });
    expect(restored.status).toBe(200);
    expect(restored.body).toMatchObject({
      attachments: { restored: 1, not_found: 0 },
    });
    expect(
      new Uint8Array((await dataProvider.getAttachment(tx.id))!.data),
    ).toEqual(new Uint8Array([4, 5, 6]));

    // Add mode: the bill follows its transaction into the added ledger.
    const added = await call("POST", "/backups/import", {
      content_base64: zip.file!.content,
      mode: "add",
      force: true,
    });
    expect(added.body).toMatchObject({
      attachments: { restored: 1, not_found: 0 },
    });

    expect(
      (
        await call("POST", "/backups/import", {
          content_base64: "%%%",
          confirm_replace: true,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call("POST", "/backups/import", {
          content: "{}",
          content_base64: zip.file!.content,
          confirm_replace: true,
        })
      ).status,
    ).toBe(400);
  });

  it("manages scheduled backup configs without exposing secrets", async () => {
    await db.backup_configs.add({
      id: "sched-1",
      frequency: 3_600_000,
      isActive: true,
      nextBackup: new Date().toISOString(),
      path: "/tmp/backups",
      encrypted: true,
      passwordHash: "super-secret-hash",
    });
    const list = await call("GET", "/backups/schedules");
    expect(JSON.stringify(list.body)).not.toContain("super-secret-hash");
    // Full backups must not carry the schedule's password either.
    const exported = await call("GET", "/backups/export");
    expect(exported.status).toBe(200);
    expect(JSON.stringify(exported)).not.toContain("super-secret-hash");
    expect(JSON.stringify(exported)).not.toContain("passwordHash");
    expect(list.body).toMatchObject({
      data: [{ id: "sched-1", is_active: true, encrypted: true }],
    });

    const patched = await ok<Entity>(
      call("PATCH", "/backups/schedules/sched-1", {
        is_active: false,
        frequency_ms: 7_200_000,
      }),
    );
    expect(patched).toMatchObject({
      is_active: false,
      frequency_ms: 7_200_000,
    });
    expect(
      (await call("PATCH", "/backups/schedules/sched-1", { frequency_ms: 5 }))
        .status,
    ).toBe(400);
    expect(
      (await call("PATCH", "/backups/schedules/sched-1", { is_active: true }))
        .status,
    ).toBe(200);
    expect((await call("DELETE", "/backups/schedules/sched-1")).status).toBe(
      204,
    );
    expect((await call("DELETE", "/backups/schedules/sched-1")).status).toBe(
      404,
    );
  });

  it("refuses passwords in the URL", async () => {
    expect(
      (await call("GET", "/backups/export", undefined, { password: "x" }))
        .status,
    ).toBe(400);
  });

  it("round-trips an encrypted backup", async () => {
    const ledger = await createLedger();
    const exported = await call("POST", "/backups/export", {
      password: "hunter2hunter2",
    });
    expect(exported.file?.filename.endsWith(".lock")).toBe(true);
    await dataProvider.clearAllData();
    expect(
      (
        await call("POST", "/backups/import", {
          content: exported.file!.content,
          confirm_replace: true,
        })
      ).status,
    ).toBe(400);
    await ok(
      call("POST", "/backups/import", {
        content: exported.file!.content,
        password: "hunter2hunter2",
        confirm_replace: true,
      }),
    );
    expect((await call("GET", `/ledgers/${ledger.id}`)).status).toBe(200);
  });
});

describe("backups: safety copies", () => {
  beforeEach(clearAll);

  interface SafetyCopy {
    id: string;
    reason: string;
    entity?: string;
    created_at: string;
    ledger_count: number;
  }
  const listCopies = async () =>
    (await ok<{ items: SafetyCopy[] }>(call("GET", "/backups/safety"))).items;
  const clearCopies = async () =>
    dataProvider.deleteSafetyBackups((await listCopies()).map((c) => c.id));
  /** Makes the next safety copy fail, as when storage is full. */
  const failNextCopy = () =>
    vi
      .spyOn(dataProvider, "saveSafetyBackup")
      .mockRejectedValueOnce(new Error("storage full"));
  const ledgerCount = async () =>
    (await ok<{ data: Entity[] }>(call("GET", "/ledgers"))).data.length;
  /** A ledger with one uncategorized transaction and a keyless local AI model. */
  const setUpAiCategorize = async () => {
    const ledger = await createLedger();
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2020-04-06",
        amount: -7,
        account: "Bank",
        vendor: "Mystery Shop",
        category: "Uncategorized",
      }),
      201,
    );
    const provider = await ok<{ id: string }>(
      call("POST", "/ai-providers", {
        name: "Local",
        type: "CUSTOM",
        baseUrl: "http://localhost:1234/v1",
        isDefault: true,
      }),
      201,
    );
    await allowAi(provider.id, "http://localhost:1234/v1");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    "Mystery Shop": { categoryName: "Shopping" },
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    );
    return {
      url: `/ledgers/${ledger.id}/transactions/categorize-missing`,
      fetchSpy,
    };
  };

  it("lists copies without their content", async () => {
    await createLedger();
    await makeSafetyBackup(dataProvider, { reason: "sync" });
    const res = await call("GET", "/backups/safety");
    expect(res.status).toBe(200);
    const items = (res.body as { items: SafetyCopy[] }).items;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ reason: "sync", ledger_count: 1 });
    expect(items[0].id).toBeTruthy();
    expect(items[0].created_at).toBeTruthy();
    expect(items[0]).not.toHaveProperty("payload");
    expect(JSON.stringify(res.body)).not.toContain("payload");
  });

  it("restores a copy, with confirmation, keeping an undo copy", async () => {
    const before = await createLedger();
    const copy = await makeSafetyBackup(dataProvider, { reason: "sync" });
    const later = await createLedger();
    const url = `/backups/safety/${copy!.id}/restore`;

    expect((await call("POST", url, {})).status).toBe(400);
    expect(
      (
        await call("POST", "/backups/safety/nope/restore", {
          confirm_restore: true,
        })
      ).status,
    ).toBe(404);

    const res = await call("POST", url, { confirm_restore: true });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ restored: copy!.id });
    expect(res.reloadUi).toBe(true);
    expect((await call("GET", `/ledgers/${before.id}`)).status).toBe(200);
    expect((await call("GET", `/ledgers/${later.id}`)).status).toBe(404);

    const items = await listCopies();
    expect(items).toHaveLength(2);
    // Both copies can share a millisecond, so find the undo copy by reason.
    expect(
      items.find((item) => item.reason === "restore_safety_copy"),
    ).toMatchObject({ ledger_count: 2 });
  });

  it("refuses to enable a schedule that is unencrypted or has no password", async () => {
    await db.backup_configs.bulkAdd([
      {
        id: "plain",
        frequency: 3_600_000,
        isActive: false,
        nextBackup: new Date().toISOString(),
        path: "/tmp/backups",
        encrypted: false,
      },
      {
        id: "no-password",
        frequency: 3_600_000,
        isActive: false,
        nextBackup: new Date().toISOString(),
        path: "/tmp/backups",
        encrypted: true,
      },
    ]);
    for (const id of ["plain", "no-password"]) {
      expect(
        (await call("PATCH", `/backups/schedules/${id}`, { is_active: true }))
          .status,
      ).toBe(409);
      expect(
        (await call("PATCH", `/backups/schedules/${id}`, { is_active: false }))
          .status,
      ).toBe(200);
    }
    expect(await db.backup_configs.get("plain")).toMatchObject({
      isActive: false,
    });
  });

  it("keeps this device's backup schedules when restoring a copy", async () => {
    await createLedger();
    const copy = await makeSafetyBackup(dataProvider, { reason: "sync" });
    await dataProvider.addBackupConfig({
      id: "made-after-the-copy",
      frequency: 3_600_000,
      isActive: true,
      nextBackup: "2026-02-02T00:00:00.000Z",
      path: "/backups",
    });

    await ok(
      call("POST", `/backups/safety/${copy!.id}/restore`, {
        confirm_restore: true,
      }),
    );

    const schedules = await ok<{ data: Entity[] }>(
      call("GET", "/backups/schedules"),
    );
    expect(schedules.data.map((schedule) => schedule.id)).toEqual([
      "made-after-the-copy",
    ]);
  });

  it("refuses to restore without an undo copy unless told to continue", async () => {
    await createLedger();
    const copy = await makeSafetyBackup(dataProvider, { reason: "sync" });
    await createLedger();
    const url = `/backups/safety/${copy!.id}/restore`;

    failNextCopy();
    const refused = await call("POST", url, { confirm_restore: true });
    expect(refused.status).toBe(409);
    expect(refused.body).toMatchObject({
      error: { code: "safety_copy_failed" },
    });
    expect(JSON.stringify(refused.body)).toContain(
      "continue_without_safety_copy",
    );
    expect(await ledgerCount()).toBe(2);

    failNextCopy();
    await ok(
      call("POST", url, {
        confirm_restore: true,
        continue_without_safety_copy: true,
      }),
    );
    expect(await ledgerCount()).toBe(1);
  });

  it("deletes a copy, with confirmation", async () => {
    const copy = await makeSafetyBackup(dataProvider, { reason: "sync" });
    const url = `/backups/safety/${copy!.id}`;
    expect((await call("DELETE", url, {})).status).toBe(400);
    expect(
      (await call("DELETE", "/backups/safety/nope", { confirm_delete: true }))
        .status,
    ).toBe(404);
    expect(await ok(call("DELETE", url, { confirm_delete: true }))).toEqual({
      deleted: 1,
    });
    expect(await listCopies()).toEqual([]);
    expect((await call("DELETE", url, { confirm_delete: true })).status).toBe(
      404,
    );
  });

  it("makes a required copy before every kind of backup restore", async () => {
    const ledger = await createLedger();
    const full = (await call("GET", "/backups/export")).file!.content;
    const ledgerOnly = (
      await call("GET", "/backups/export", undefined, { ledger_id: ledger.id })
    ).file!.content;
    const otherVersion = JSON.stringify({
      ...JSON.parse(full),
      appVersion: "0.0.1",
    });

    const restores: Record<string, unknown>[] = [
      { content: ledgerOnly, ledger_id: ledger.id },
      { content: full },
      { content: otherVersion, force: true },
    ];
    for (const body of restores) {
      const label = Object.keys(body).join("+");
      await clearCopies();
      await ok(
        call("POST", "/backups/import", { ...body, confirm_replace: true }),
      );
      const items = await listCopies();
      expect(items, label).toHaveLength(1);
      expect(items[0].reason, label).toBe("restore_file");

      failNextCopy();
      const refused = await call("POST", "/backups/import", {
        ...body,
        confirm_replace: true,
      });
      expect(refused.status, label).toBe(409);
      expect(refused.body).toMatchObject({
        error: { code: "safety_copy_failed" },
      });

      failNextCopy();
      await ok(
        call("POST", "/backups/import", {
          ...body,
          confirm_replace: true,
          continue_without_safety_copy: true,
        }),
      );
    }
  });

  it("makes a copy before each CSV import, but not for a dry run", async () => {
    const ledger = await createLedger();
    const imports = [
      {
        kind: "transactions",
        entity: "transactions",
        csv: [
          "Date;Account;Vendor;Category;Sub Category;Amount;Remarks;Currency;Frequency;End Date",
          "01/02/2021;Bank;Cafe;Food;;-3;;USD;None;",
        ].join("\n"),
      },
      {
        kind: "accounts",
        entity: "accounts",
        csv: "Account Name,Currency,Starting Balance,Remarks\nSavings,USD,10,",
      },
      { kind: "vendors", entity: "payees", csv: "Vendor Name\nBakery" },
      {
        kind: "categories",
        entity: "categories",
        csv: "Category Name,Sub Category Name\nHome,Rent",
      },
    ];
    for (const { kind, entity, csv } of imports) {
      await clearCopies();
      const url = `/ledgers/${ledger.id}/${kind}/import`;
      await ok(call("POST", url, { csv, dry_run: true }));
      expect(await listCopies(), `${kind} dry run`).toEqual([]);

      await ok(call("POST", url, { csv }), 201);
      const items = await listCopies();
      expect(items, kind).toHaveLength(1);
      expect(items[0]).toMatchObject({ reason: "csv_import", entity });
    }

    // A malformed file changes nothing, so it makes no copy.
    await clearCopies();
    expect(
      (
        await call("POST", `/ledgers/${ledger.id}/transactions/import`, {
          csv: "Date;Amount\n01/01/2020;5",
        })
      ).status,
    ).toBe(400);
    expect(await listCopies()).toEqual([]);
  });

  it("still imports when the copy cannot be made", async () => {
    const ledger = await createLedger();
    failNextCopy();
    await ok(
      call("POST", `/ledgers/${ledger.id}/vendors/import`, {
        csv: "Vendor Name\nBakery",
      }),
      201,
    );
    const vendors = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/vendors`),
    );
    expect(vendors.data.map((v) => v.name)).toContain("Bakery");
    expect(await listCopies()).toEqual([]);
  });

  it("makes a copy before Categorize missing writes AI results", async () => {
    const { url, fetchSpy } = await setUpAiCategorize();
    try {
      // History only (no AI): no copy.
      await ok(call("POST", url, {}));
      expect(await listCopies()).toEqual([]);
      // A dry run writes nothing: no copy.
      await ok(call("POST", url, { use_ai: true, dry_run: true }));
      expect(await listCopies()).toEqual([]);

      const result = await ok<{ categorized: number }>(
        call("POST", url, { use_ai: true }),
      );
      expect(result.categorized).toBe(1);
      const items = await listCopies();
      expect(items).toHaveLength(1);
      expect(items[0].reason).toBe("ai_categorize");
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("still categorizes with AI when the copy cannot be made", async () => {
    const { url, fetchSpy } = await setUpAiCategorize();
    try {
      failNextCopy();
      const result = await ok<{ categorized: number }>(
        call("POST", url, { use_ai: true }),
      );
      expect(result.categorized).toBe(1);
      expect(await listCopies()).toEqual([]);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

describe("analytics, insights and reports", () => {
  beforeEach(clearAll);

  const seed = async () => {
    const ledger = await createLedger();
    await ok(
      call("POST", `/ledgers/${ledger.id}/accounts`, {
        name: "Bank",
        currency: "USD",
        starting_balance: 500,
      }),
      201,
    );
    // The local day: what the analytics default range ends on.
    const today = format(new Date(), "yyyy-MM-dd");
    const rows = [
      { amount: 3000, vendor: "Employer", category: "Salary" },
      { amount: -120, vendor: "Grocer", category: "Food" },
      { amount: -30, vendor: "Cafe", category: "Food" },
    ];
    for (const r of rows) {
      await ok(
        call("POST", `/ledgers/${ledger.id}/transactions`, {
          date: today,
          account: "Bank",
          ...r,
        }),
        201,
      );
    }
    return ledger;
  };

  it("computes analytics and downloads CSV", async () => {
    const ledger = await seed();
    const analytics = await ok<{
      totals: { income: number; expenses: number; net: number };
      byCategory: { category: string; expenses: number; share: number }[];
    }>(call("GET", `/ledgers/${ledger.id}/analytics`));
    expect(analytics.totals).toMatchObject({
      income: 3000,
      expenses: 150,
      net: 2850,
    });
    expect(analytics.byCategory[0]).toMatchObject({
      category: "Food",
      expenses: 150,
      share: 100,
    });

    const csv = await call(
      "GET",
      `/ledgers/${ledger.id}/analytics`,
      undefined,
      { format: "csv" },
    );
    expect(csv.file?.contentType).toContain("text/csv");
    expect(csv.file?.content.split("\r\n")[0]).toBe(
      "type,key,income,expenses,net,count,currency",
    );

    const download = await call(
      "GET",
      `/ledgers/${ledger.id}/analytics`,
      undefined,
      { download: "true" },
    );
    expect(download.file?.filename).toMatch(/^analytics-.*\.json$/);
    expect(
      (
        await call("GET", `/ledgers/${ledger.id}/analytics`, undefined, {
          format: "xml",
        })
      ).status,
    ).toBe(400);
  });

  it("leaves transfers out of every total, however the category is written", async () => {
    const ledger = await seed();
    // The local day: what the analytics default range ends on.
    const today = format(new Date(), "yyyy-MM-dd");
    for (const category of ["Transfer", " transfer ", "TRANSFER"]) {
      await ok(
        call("POST", `/ledgers/${ledger.id}/transactions`, {
          date: today,
          account: "Bank",
          amount: -500,
          vendor: "Savings",
          category,
        }),
        201,
      );
    }
    const analytics = await ok<{ totals: { expenses: number } }>(
      call("GET", `/ledgers/${ledger.id}/analytics`),
    );
    const report = await ok<{ totalExpenses: number }>(
      call("GET", `/ledgers/${ledger.id}/reports/income-expense`),
    );
    // The same 150 as before: no screen or route counts the moved money.
    expect(analytics.totals.expenses).toBe(150);
    expect(report.totalExpenses).toBe(150);
    const withTransfers = await ok<{ totals: { expenses: number } }>(
      call("GET", `/ledgers/${ledger.id}/analytics`, undefined, {
        include_transfers: "true",
      }),
    );
    expect(withTransfers.totals.expenses).toBe(1650);
  });

  it("keeps transfers out of an account budget's spent_amount", async () => {
    const ledger = await seed();
    // The local day: what the analytics default range ends on.
    const today = format(new Date(), "yyyy-MM-dd");
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: today,
        account: "Bank",
        amount: -500,
        vendor: "Savings",
        category: "transfer",
      }),
      201,
    );
    const budget = await ok<Entity>(
      call("POST", `/ledgers/${ledger.id}/budgets`, {
        budget_scope: "account",
        scope_name: "Bank",
        target_amount: 1000,
      }),
      201,
    );
    // The seed's 3000 in and 150 out, with the 500 moved to savings ignored.
    expect(budget.spent_amount).toBe(-2850);
  });

  it("reports net worth and income/expense", async () => {
    const ledger = await seed();
    const nw = await ok<{ netWorth: number; accounts: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/reports/net-worth`),
    );
    expect(nw.netWorth).toBe(3350);
    const ie = await ok<{ totalExpenses: number }>(
      call("GET", `/ledgers/${ledger.id}/reports/income-expense`),
    );
    expect(ie.totalExpenses).toBe(150);
    expect(
      (await call("GET", `/ledgers/${ledger.id}/reports/bogus`)).status,
    ).toBe(404);
    expect(
      (
        await call("GET", `/ledgers/${ledger.id}/reports/trends`, undefined, {
          format: "csv",
        })
      ).file,
    ).toBeDefined();
  });

  it("generates insights with budget health", async () => {
    const ledger = await seed();
    await ok(
      call("POST", `/ledgers/${ledger.id}/budgets`, {
        category: "Food",
        target_amount: 100,
      }),
      201,
    );
    const insights = await ok<{
      budgets: { status: string; spent: number }[];
      trends: unknown;
    }>(call("GET", `/ledgers/${ledger.id}/insights`));
    expect(insights.budgets[0]).toMatchObject({
      status: "critical",
      spent: 150,
    });
    expect(insights.trends).toBeDefined();
  });
});

describe("maintenance: transfers, duplicates, categorize, reconcile", () => {
  beforeEach(clearAll);

  const addTx = (ledgerId: string, tx: Record<string, unknown>) =>
    ok<Entity>(call("POST", `/ledgers/${ledgerId}/transactions`, tx), 201);

  it("detects and links transfer pairs, with a dry run first", async () => {
    const ledger = await createLedger();
    // Two legs of one transfer, entered by hand without being linked.
    await addTx(ledger.id, {
      date: "2020-01-10",
      amount: -150,
      account: "Checking",
      vendor: "Savings",
      category: "Misc",
    });
    await addTx(ledger.id, {
      date: "2020-01-10",
      amount: 150,
      account: "Savings",
      vendor: "Checking",
      category: "Misc",
    });
    await addTx(ledger.id, {
      date: "2020-01-12",
      amount: -9,
      account: "Checking",
      vendor: "Cafe",
      category: "Food",
    });
    const base = `/ledgers/${ledger.id}/transactions/detect-transfers`;

    const preview = await ok<{
      pairs_found: number;
      linked: number;
      pairs: unknown[];
    }>(call("POST", base, { dry_run: true }));
    expect(preview).toMatchObject({ pairs_found: 1, linked: 0 });
    const untouched = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`),
    );
    expect(untouched.data.every((t) => !t.transfer_id)).toBe(true);

    const result = await ok<{ linked: number }>(
      call("POST", base, { keep_categories: false }),
    );
    expect(result.linked).toBe(1);
    const after = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`, undefined, {
        category: "Transfer",
      }),
    );
    expect(after.data).toHaveLength(2);
    // Running it again finds nothing new.
    expect(
      (await ok<{ pairs_found: number }>(call("POST", base, {}))).pairs_found,
    ).toBe(0);
  });

  it("cleans duplicate recurring instances only after confirmation", async () => {
    const ledger = await createLedger();
    const base = {
      user_id: ledger.id,
      date: "2020-02-01",
      amount: -50,
      currency: "USD",
      account: "Bank",
      vendor: "Gym",
      category: "Health",
      recurrence_id: "r1",
    };
    await db.transactions.bulkAdd([
      { ...base, id: "t1", created_at: "2020-02-01T00:00:00Z" },
      { ...base, id: "t2", created_at: "2020-02-01T00:00:01Z" },
      { ...base, id: "t3", created_at: "2020-02-01T00:00:02Z" },
      {
        ...base,
        id: "t4",
        date: "2020-03-01",
        created_at: "2020-03-01T00:00:00Z",
      },
    ]);
    const url = `/ledgers/${ledger.id}/transactions/cleanup-duplicates`;

    const preview = await ok<{
      duplicates_found: number;
      transaction_ids: string[];
    }>(call("POST", url, { dry_run: true }));
    expect(preview.transaction_ids.sort()).toEqual(["t2", "t3"]);
    expect((await call("POST", url, {})).status).toBe(400); // needs confirm_delete
    const done = await ok<{ deleted: number }>(
      call("POST", url, { confirm_delete: true }),
    );
    expect(done.deleted).toBe(2);
    expect(
      (
        await ok<{ total: number }>(
          call("GET", `/ledgers/${ledger.id}/transactions`),
        )
      ).total,
    ).toBe(2);
  });

  it("categorizes uncategorized transactions from vendor history", async () => {
    const ledger = await createLedger();
    await addTx(ledger.id, {
      date: "2020-04-01",
      amount: -4,
      account: "Bank",
      vendor: "Starbucks",
      category: "Coffee",
      sub_category: "Latte",
    });
    await addTx(ledger.id, {
      date: "2020-04-05",
      amount: -5,
      account: "Bank",
      vendor: "starbucks",
      category: "Uncategorized",
    });
    await addTx(ledger.id, {
      date: "2020-04-06",
      amount: -7,
      account: "Bank",
      vendor: "Mystery Shop",
      category: "Uncategorized",
    });
    const url = `/ledgers/${ledger.id}/transactions/categorize-missing`;

    const preview = await ok<{
      matched: number;
      categorized: number;
      still_uncategorized: number;
    }>(call("POST", url, { dry_run: true }));
    expect(preview).toMatchObject({
      matched: 1,
      categorized: 0,
      still_uncategorized: 1,
    });

    const result = await ok<{
      categorized: number;
      sources: { history: number; ai: number };
    }>(call("POST", url, {}));
    expect(result).toMatchObject({
      categorized: 1,
      sources: { history: 1, ai: 0 },
    });
    const coffee = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`, undefined, {
        category: "Coffee",
      }),
    );
    expect(coffee.data).toHaveLength(2);
    expect(
      coffee.data.some(
        (t) => t.sub_category === "Latte" && t.vendor === "starbucks",
      ),
    ).toBe(true);

    // AI is opt-in and refuses to run without a configured provider.
    const noAi = await call("POST", url, { use_ai: true });
    expect(noAi.status).toBe(400);
    expect(noAi.body).toMatchObject({ error: { code: "ai_not_configured" } });

    // A hosted provider still needs its key.
    const hosted = await ok<{ id: string }>(
      call("POST", "/ai-providers", {
        name: "Hosted",
        type: "OPENAI",
        baseUrl: "https://api.openai.com/v1",
        isDefault: true,
      }),
      201,
    );
    const noKey = await call("POST", url, { use_ai: true });
    expect(noKey.status).toBe(400);
    expect(noKey.body).toMatchObject({ error: { code: "ai_not_configured" } });
    await call("DELETE", `/ai-providers/${hosted.id}`);

    // A local model (custom, OpenAI-compatible) runs without a key, so the
    // request goes ahead and carries no Authorization header.
    const localProvider = await ok<{ id: string }>(
      call("POST", "/ai-providers", {
        name: "Local",
        type: "CUSTOM",
        baseUrl: "http://localhost:1234/v1",
        isDefault: true,
      }),
      201,
    );
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("server not running"));
    try {
      // Nothing is sent until the app's permission prompt was answered "yes"
      // for this provider at this address.
      const notAllowed = await call("POST", url, { use_ai: true });
      expect(notAllowed.status).toBe(409);
      expect(notAllowed.body).toMatchObject({
        error: { code: "ai_permission_needed" },
      });
      expect(JSON.stringify(notAllowed.body)).toContain("localhost:1234");
      expect(fetchSpy).not.toHaveBeenCalled();

      await allowAi(localProvider.id, "http://localhost:1234/v1");
      const local = await call("POST", url, { use_ai: true });
      expect(local.status).toBe(502);
      expect(local.body).toMatchObject({ error: { code: "ai_failed" } });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const headers = (fetchSpy.mock.calls[0][1]?.headers ?? {}) as Record<
        string,
        string
      >;
      expect(headers.Authorization).toBeUndefined();

      // Moving the provider to another address needs a fresh "yes": the
      // earlier permission was for the old address only.
      await ok(
        call("PATCH", `/ai-providers/${localProvider.id}`, {
          baseUrl: "https://elsewhere.example/v1",
        }),
      );
      const moved = await call("POST", url, { use_ai: true });
      expect(moved.status).toBe(409);
      expect(JSON.stringify(moved.body)).toContain("elsewhere.example");
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("reconciles account balances", async () => {
    const ledger = await createLedger();
    await ok(
      call("POST", `/ledgers/${ledger.id}/accounts`, {
        name: "Bank",
        currency: "USD",
        starting_balance: 100,
      }),
      201,
    );
    await addTx(ledger.id, {
      date: "2020-05-01",
      amount: -30,
      account: "Bank",
      vendor: "Shop",
      category: "Misc",
    });
    const url = `/ledgers/${ledger.id}/accounts/reconcile`;

    const preview = await ok<{
      results: { system_balance: number; difference: number }[];
    }>(
      call("POST", url, {
        dry_run: true,
        adjustments: [{ account: "Bank", actual_balance: 80 }],
      }),
    );
    expect(preview.results[0]).toMatchObject({
      system_balance: 70,
      difference: 10,
    });

    const done = await ok<{
      adjusted: number;
      results: { transaction_id: string }[];
    }>(
      call("POST", url, {
        adjustments: [{ account: "Bank", actual_balance: 80 }],
      }),
    );
    expect(done.adjusted).toBe(1);
    const tx = await ok<Entity>(
      call(
        "GET",
        `/ledgers/${ledger.id}/transactions/${done.results[0].transaction_id}`,
      ),
    );
    expect(tx).toMatchObject({
      vendor: "Balance Adjustment",
      category: "Adjustment",
      amount: 10,
    });
    const accounts = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/accounts`),
    );
    expect(accounts.data[0].balance).toBe(80);

    // Already matching: nothing to adjust. Unknown account: 404.
    const again = await ok<{ adjusted: number }>(
      call("POST", url, {
        adjustments: [{ account: "Bank", actual_balance: 80 }],
      }),
    );
    expect(again.adjusted).toBe(0);
    expect(
      (
        await call("POST", url, {
          adjustments: [{ account: "Nope", actual_balance: 1 }],
        })
      ).status,
    ).toBe(404);
  });
});

describe("maintenance: duplicates and unused entities", () => {
  beforeEach(clearAll);

  it("suggests duplicates and merges accounts", async () => {
    const ledger = await createLedger();
    for (const name of ["Joint Checking", "joint  checking.", "Savings"]) {
      await ok(
        call("POST", `/ledgers/${ledger.id}/accounts`, {
          name,
          currency: "USD",
        }),
        201,
      );
    }
    const groups = await ok<{
      groups_found: number;
      data: { suggested_target: string; names: string[] }[];
    }>(call("GET", `/ledgers/${ledger.id}/accounts/duplicates`));
    expect(groups.groups_found).toBe(1);
    expect(groups.data[0].names).toHaveLength(2);

    const target = groups.data[0].suggested_target;
    const source = groups.data[0].names.find((n) => n !== target)!;
    await addTx(ledger.id, {
      date: "2020-06-01",
      amount: -5,
      account: source,
      vendor: "Shop",
      category: "Misc",
    });
    expect(
      (
        await call("POST", `/ledgers/${ledger.id}/accounts/merge`, {
          target,
          sources: [source],
        })
      ).status,
    ).toBe(204);
    const txs = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`),
    );
    expect(txs.data[0].account).toBe(target);
    expect(
      (
        await call("POST", `/ledgers/${ledger.id}/accounts/merge`, {
          target,
          sources: ["Ghost"],
        })
      ).status,
    ).toBe(404);
  });

  const addTx = (ledgerId: string, tx: Record<string, unknown>) =>
    ok<Entity>(call("POST", `/ledgers/${ledgerId}/transactions`, tx), 201);

  it("lists and removes unused vendors and categories safely", async () => {
    const ledger = await createLedger();
    await addTx(ledger.id, {
      date: "2020-07-01",
      amount: -1,
      account: "Bank",
      vendor: "Used Vendor",
      category: "Used Cat",
    });
    await ok(
      call("POST", `/ledgers/${ledger.id}/vendors`, { name: "Orphan Vendor" }),
      201,
    );
    await ok(
      call("POST", `/ledgers/${ledger.id}/vendors`, { name: "orphan vendor " }),
      201,
    );
    await ok(
      call("POST", `/ledgers/${ledger.id}/categories`, { name: "Orphan Cat" }),
      201,
    );
    // A recurring schedule keeps its vendor and category alive.
    await ok(
      call("POST", `/ledgers/${ledger.id}/scheduled-transactions`, {
        date: "2030-01-01",
        amount: -1,
        account: "Bank",
        vendor: "Sched Vendor",
        category: "Sched Cat",
        frequency: "1m",
      }),
      201,
    );

    const vendors = await ok<{ data: { name: string }[] }>(
      call("GET", `/ledgers/${ledger.id}/vendors/unused`),
    );
    expect(vendors.data.map((v) => v.name).sort()).toEqual([
      "Orphan Vendor",
      "orphan vendor",
    ]);
    const cats = await ok<{ data: { name: string }[] }>(
      call("GET", `/ledgers/${ledger.id}/categories/unused`),
    );
    expect(cats.data.map((c) => c.name)).toEqual(["Orphan Cat"]);

    const dupes = await ok<{ groups_found: number }>(
      call("GET", `/ledgers/${ledger.id}/vendors/duplicates`),
    );
    expect(dupes.groups_found).toBe(1);

    const url = `/ledgers/${ledger.id}/vendors/cleanup`;
    expect(
      (
        await ok<{ unused_found: number; deleted: number }>(
          call("POST", url, { dry_run: true }),
        )
      ).deleted,
    ).toBe(0);
    expect((await call("POST", url, {})).status).toBe(400);
    const usedId = (
      await ok<{ data: Entity[] }>(call("GET", `/ledgers/${ledger.id}/vendors`))
    ).data.find((v) => v.name === "Used Vendor")!.id;
    expect(
      (await call("POST", url, { ids: [usedId], confirm_delete: true })).status,
    ).toBe(400);
    expect(
      (
        await ok<{ deleted: number }>(
          call("POST", url, { confirm_delete: true }),
        )
      ).deleted,
    ).toBe(2);

    const catUrl = `/ledgers/${ledger.id}/categories/cleanup`;
    expect(
      (
        await ok<{ deleted: number }>(
          call("POST", catUrl, { confirm_delete: true }),
        )
      ).deleted,
    ).toBe(1);
    const remaining = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/categories`),
    );
    expect(remaining.data.map((c) => c.name).sort()).toEqual([
      "Sched Cat",
      "Used Cat",
    ]);
  });
});

describe("CSV import and export", () => {
  beforeEach(clearAll);

  it("round-trips transactions in the app's CSV format", async () => {
    const source = await createLedger();
    await ok(
      call("POST", `/ledgers/${source.id}/accounts`, {
        name: "Bank",
        currency: "USD",
      }),
      201,
    );
    for (const tx of [
      {
        date: "2020-08-01",
        amount: -12.5,
        account: "Bank",
        vendor: "=SUM(A1)",
        category: "Food",
        remarks: "a;b",
      },
      {
        date: "2020-08-02",
        amount: 100,
        account: "Bank",
        vendor: "Employer",
        category: "Salary",
      },
    ]) {
      await ok(call("POST", `/ledgers/${source.id}/transactions`, tx), 201);
    }
    const exported = await call(
      "GET",
      `/ledgers/${source.id}/transactions/export`,
    );
    expect(exported.file?.contentType).toContain("text/csv");
    const csv = exported.file!.content;
    expect(csv.split("\r\n")[0]).toBe(
      "Date;Account;Vendor;Category;Sub Category;Amount;Remarks;Currency;transfer_id;is_scheduled_origin;Frequency;End Date",
    );
    expect(csv).toContain("'=SUM(A1)"); // formula injection neutralised
    expect(csv).toContain("01/08/2020");

    const target = await createLedger();
    const dry = await ok<{ imported: number; rows: number }>(
      call("POST", `/ledgers/${target.id}/transactions/import`, {
        csv,
        dry_run: true,
      }),
    );
    expect(dry).toMatchObject({ rows: 2, imported: 0 });
    const result = await ok<{ imported: number; skipped: number }>(
      call("POST", `/ledgers/${target.id}/transactions/import`, { csv }),
      201,
    );
    expect(result).toMatchObject({ imported: 2, skipped: 0 });
    const copied = await ok<{ data: Entity[]; total: number }>(
      call("GET", `/ledgers/${target.id}/transactions`),
    );
    expect(copied.total).toBe(2);
    expect(
      copied.data.some((t) => t.amount === -12.5 && t.account === "Bank"),
    ).toBe(true);
  });

  it("keeps sub-categories when importing transactions from CSV", async () => {
    const ledger = await createLedger();
    const csv = [
      "Date;Account;Vendor;Category;Sub Category;Amount;Remarks;Currency;Frequency;End Date",
      "01/02/2021;Bank;Cafe;Food;Coffee;-3;;USD;None;",
      "02/02/2021;Bank;Cafe;Food;Coffee;-4;;USD;None;",
      "03/02/2021;Bank;Shop;Home;;-9;;USD;None;",
    ].join("\n");
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions/import`, { csv }),
      201,
    );
    const list = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`, undefined, {
        sub_category: "Coffee",
      }),
    );
    expect(list.data).toHaveLength(2);
    const categories = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/categories`),
    );
    expect(JSON.stringify(categories.data)).toContain("Coffee");
  });

  it("rejects malformed transaction CSVs with useful details", async () => {
    const ledger = await createLedger();
    const url = `/ledgers/${ledger.id}/transactions/import`;
    const res = await call("POST", url, { csv: "Date;Amount\n01/01/2020;5" });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("Account");
    expect((await call("POST", url, { csv: "" })).status).toBe(400);
  });

  it("exports and imports accounts, vendors and categories", async () => {
    const a = await createLedger();
    await ok(
      call("POST", `/ledgers/${a.id}/accounts`, {
        name: "Main, Joint",
        currency: "EUR",
        starting_balance: 250,
        remarks: 'He said "hi"',
      }),
      201,
    );
    await ok(call("POST", `/ledgers/${a.id}/vendors`, { name: "Cafe" }), 201);
    await ok(
      call("POST", `/ledgers/${a.id}/categories`, {
        name: "Food",
        sub_categories: ["Takeaway", "Groceries"],
      }),
      201,
    );
    const b = await createLedger();

    for (const [kind, header] of [
      ["accounts", "Account Name,Currency,Starting Balance,Remarks"],
      ["vendors", "Vendor Name"],
      ["categories", "Category Name,Sub Category Name"],
    ] as const) {
      const exported = await call("GET", `/ledgers/${a.id}/${kind}/export`);
      expect(exported.file!.content.split("\r\n")[0]).toBe(header);
      const csv = exported.file!.content;
      const dry = await ok<{ created: number }>(
        call("POST", `/ledgers/${b.id}/${kind}/import`, { csv, dry_run: true }),
      );
      expect(dry.created).toBeGreaterThan(0);
      await ok(call("POST", `/ledgers/${b.id}/${kind}/import`, { csv }), 201);
      // Importing again creates nothing new.
      const again = await ok<{ created: number }>(
        call("POST", `/ledgers/${b.id}/${kind}/import`, { csv }),
        201,
      );
      expect(again.created).toBe(0);
    }

    const accounts = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${b.id}/accounts`),
    );
    expect(accounts.data[0]).toMatchObject({
      name: "Main, Joint",
      currency: "EUR",
      starting_balance: 250,
    });
    const cats = await ok<{ data: { sub_categories: unknown[] }[] }>(
      call("GET", `/ledgers/${b.id}/categories`),
    );
    expect(cats.data[0].sub_categories).toHaveLength(2);
    expect(
      (
        await call("POST", `/ledgers/${b.id}/vendors/import`, {
          csv: "Wrong\nx",
        })
      ).status,
    ).toBe(400);
  });
});

describe("bulk account edit", () => {
  beforeEach(clearAll);

  const setUp = async () => {
    const ledger = await createLedger();
    const make = (body: Record<string, unknown>) =>
      ok<Entity>(call("POST", `/ledgers/${ledger.id}/accounts`, body), 201);
    const checking = await make({ name: "Main", currency: "EUR" });
    const card = await make({ name: "Card", currency: "EUR" });
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2026-01-05",
        account: "Main",
        vendor: "Cafe",
        category: "Food",
        amount: -3,
      }),
      201,
    );
    return { ledger, checking, card, url: `/ledgers/${ledger.id}/accounts` };
  };

  it("changes several accounts at once, and a dry run changes nothing", async () => {
    const { ledger, checking, card, url } = await setUp();
    const body = {
      updates: [
        { id: checking.id, currency: "USD", starting_balance: 3697.61 },
        { id: card.id, type: "Credit Card", credit_limit: 3750 },
      ],
    };

    const dry = await ok<{ updated: number; changes: unknown[] }>(
      call("PATCH", url, { ...body, dry_run: true }),
    );
    expect(dry).toMatchObject({ dry_run: true, updated: 2, unchanged: 0 });
    expect(dry.changes).toEqual([
      {
        id: checking.id,
        name: "Main",
        changes: { currency: "USD", starting_balance: 3697.61 },
      },
      {
        id: card.id,
        name: "Card",
        changes: { type: "Credit Card", credit_limit: 3750 },
      },
    ]);
    const untouched = await ok<Entity>(call("GET", `${url}/${checking.id}`));
    expect(untouched).toMatchObject({ currency: "EUR", starting_balance: 0 });

    expect(await ok(call("PATCH", url, body))).toMatchObject({
      dry_run: false,
      updated: 2,
    });
    expect(
      await ok<Entity>(call("GET", `${url}/${checking.id}`)),
    ).toMatchObject({
      currency: "USD",
      starting_balance: 3697.61,
      type: "Checking",
    });
    expect(await ok<Entity>(call("GET", `${url}/${card.id}`))).toMatchObject({
      type: "Credit Card",
      credit_limit: 3750,
    });
    // The new currency reaches the account's transactions.
    const txs = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`, undefined, {
        account: "Main",
      }),
    );
    expect(txs.data[0]).toMatchObject({ currency: "USD" });

    // Same values again change nothing; null clears the limit.
    expect(await ok(call("PATCH", url, body))).toMatchObject({
      updated: 0,
      unchanged: 2,
    });
    await ok(
      call("PATCH", url, { updates: [{ id: card.id, credit_limit: null }] }),
    );
    expect(
      (await ok<Entity>(call("GET", `${url}/${card.id}`))).credit_limit,
    ).toBeUndefined();
  });

  it("refuses unknown, repeated or invalid updates and changes nothing", async () => {
    const { checking, card, url } = await setUp();
    const other = await createLedger();
    const otherAccount = await ok<Entity>(
      call("POST", `/ledgers/${other.id}/accounts`, {
        name: "Elsewhere",
        currency: "EUR",
      }),
      201,
    );
    const status = async (body: unknown) =>
      (await call("PATCH", url, body)).status;

    expect(
      await status({
        updates: [
          { id: checking.id, type: "Savings" },
          { id: otherAccount.id, type: "Savings" },
        ],
      }),
    ).toBe(404);
    expect(
      await status({
        updates: [
          { id: card.id, type: "Savings" },
          { id: card.id, type: "Other" },
        ],
      }),
    ).toBe(400);
    expect(await status({ updates: [] })).toBe(400);
    expect(await status({ updates: [{ id: card.id, type: "Wallet" }] })).toBe(
      400,
    );
    expect(await status({ updates: [{ id: card.id, credit_limit: -1 }] })).toBe(
      400,
    );
    expect(await status({ updates: [{ id: card.id, name: "New" }] })).toBe(400);
    expect(
      await ok<Entity>(call("GET", `${url}/${checking.id}`)),
    ).toMatchObject({ type: "Checking" });
  });
});

describe("accounts CSV import, flexible columns", () => {
  beforeEach(clearAll);

  it("reads European amounts, other column names and the type from a group", async () => {
    const ledger = await createLedger();
    const csv = [
      "Name;Status;Group Name;Currency;Opening Balance;Notes",
      'Main;Open;Primary;EUR;3.697,61;"IBAN line 1',
      'line 2"',
      "Rainy Day;Open;Savings;EUR;1.300,00;",
      "Card CC;Open;Primary;EUR;-111,97;",
      "Broker;Open;Investments;usd;25,90;",
      "Auto Loan;Open;Debt;EUR;-35.461,36;",
      ";;;;Approx. Available EUR;",
    ].join("\n");
    const dry = await ok<{ created: number; invalid: number }>(
      call("POST", `/ledgers/${ledger.id}/accounts/import`, {
        csv,
        dry_run: true,
      }),
    );
    expect(dry).toMatchObject({ created: 5, invalid: 1 });
    await ok(
      call("POST", `/ledgers/${ledger.id}/accounts/import`, { csv }),
      201,
    );
    const { data } = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/accounts`),
    );
    const byName = Object.fromEntries(data.map((a) => [a.name, a]));
    expect(byName["Main"]).toMatchObject({
      starting_balance: 3697.61,
      type: "Checking",
      remarks: "IBAN line 1\nline 2",
    });
    expect(byName["Rainy Day"]).toMatchObject({
      starting_balance: 1300,
      type: "Savings",
    });
    expect(byName["Card CC"]).toMatchObject({
      starting_balance: -111.97,
      type: "Credit Card",
    });
    expect(byName["Broker"]).toMatchObject({
      starting_balance: 25.9,
      type: "Investment",
      currency: "USD",
    });
    expect(byName["Auto Loan"]).toMatchObject({
      starting_balance: -35461.36,
      type: "Other",
    });
  });

  it("reads the columns and amount format given, like the column picker", async () => {
    const ledger = await createLedger();
    const csv = [
      "Label,Kind,Opening,Ccy,Bank",
      "Pot,savings,1.500,EUR,First",
      "Card,Credit Card,-20,EUR,Second",
    ].join("\n");
    const url = `/ledgers/${ledger.id}/accounts/import`;
    await ok(
      call("POST", url, {
        csv,
        columns: {
          name: "Label",
          type: "Kind",
          starting_balance: "Opening",
          currency: "Ccy",
        },
        decimal_separator: ",",
      }),
      201,
    );
    const { data } = await ok<{ data: Entity[] }>(
      call("GET", `/ledgers/${ledger.id}/accounts`),
    );
    const byName = Object.fromEntries(data.map((a) => [a.name, a]));
    // "Bank" was left out, so it is not read as remarks or anything else.
    expect(byName["Pot"]).toMatchObject({
      starting_balance: 1500,
      type: "Savings",
      currency: "EUR",
    });
    expect(byName["Pot"].remarks).not.toBe("First");
    expect(byName["Card"]).toMatchObject({
      starting_balance: -20,
      type: "Credit Card",
    });

    // A column the file does not have, or a field the API does not know.
    expect(
      (await call("POST", url, { csv, columns: { name: "Nope" } })).status,
    ).toBe(400);
    expect(
      (
        await call("POST", url, {
          csv,
          columns: { name: "Label", colour: "Kind" },
        })
      ).status,
    ).toBe(400);
    expect(
      (await call("POST", url, { csv, decimal_separator: "x" })).status,
    ).toBe(400);
  });

  it("refuses a file with no account name column", async () => {
    const ledger = await createLedger();
    const res = await call("POST", `/ledgers/${ledger.id}/accounts/import`, {
      csv: "Currency,Balance\nEUR,5",
    });
    expect(res.status).toBe(400);
  });
});

describe("settings and ledger shape", () => {
  beforeEach(clearAll);

  it("reads and changes global settings atomically", async () => {
    const defaults = await ok<Record<string, unknown>>(
      call("GET", "/settings"),
    );
    expect(defaults).toMatchObject({
      default_ai_provider_id: null,
      ai_enabled: false,
    });
    // "Future Transactions" was removed: the setting never changed anything.
    expect(defaults).not.toHaveProperty("future_months");

    const provider = await ok<Entity>(
      call("POST", "/ai-providers", {
        name: "P",
        type: "CUSTOM",
        baseUrl: "http://localhost:1/v1",
      }),
      201,
    );
    const changed = await ok<Record<string, unknown>>(
      call("PATCH", "/settings", {
        base_currency: "eur",
        language: "es",
        default_ai_provider_id: provider.id,
      }),
    );
    expect(changed).toMatchObject({
      base_currency: "EUR",
      language: "es",
      default_ai_provider_id: provider.id,
      ai_enabled: true,
    });

    // A bad value changes nothing.
    expect(
      (
        await call("PATCH", "/settings", {
          base_currency: "usd",
          language: "xx",
        })
      ).status,
    ).toBe(404);
    expect(
      (await ok<{ base_currency: string }>(call("GET", "/settings")))
        .base_currency,
    ).toBe("EUR");
    expect((await call("PATCH", "/settings", { language: 5 })).status).toBe(
      400,
    );
    expect(
      (await call("PATCH", "/settings", { default_ai_provider_id: "nope" }))
        .status,
    ).toBe(404);

    // A script written before the removal still works: the field is ignored,
    // not rejected, and nothing about it is stored or returned.
    const old = await ok<Record<string, unknown>>(
      call("PATCH", "/settings", { future_months: 9, language: "en" }),
    );
    expect(old).toMatchObject({ language: "en" });
    expect(old).not.toHaveProperty("future_months");
    expect(localStorage.getItem("futureMonths")).toBeNull();

    const disabled = await ok<Record<string, unknown>>(
      call("PATCH", "/settings", { default_ai_provider_id: null }),
    );
    expect(disabled).toMatchObject({
      default_ai_provider_id: null,
      ai_enabled: false,
    });
  });

  it("gives every ledger the same shape", async () => {
    const created = await createLedger();
    expect(created).toMatchObject({ icon: "building", short_name: "" });
    // A ledger stored without these fields (older data) is normalised on read.
    await db.ledgers.put({
      id: "legacy",
      name: "Legacy",
      currency: "USD",
      created_at: new Date().toISOString(),
      last_accessed: new Date().toISOString(),
    });
    const list = await ok<{ data: Entity[] }>(call("GET", "/ledgers"));
    expect(
      list.data.every(
        (l) => typeof l.icon === "string" && typeof l.short_name === "string",
      ),
    ).toBe(true);
  });
});

describe("OpenAPI document", () => {
  it("describes every route with its request schema", async () => {
    const spec = await ok<{
      openapi: string;
      paths: Record<
        string,
        Record<
          string,
          { requestBody?: unknown; parameters: { name: string }[] }
        >
      >;
    }>(call("GET", "/openapi.json"));
    expect(spec.openapi).toBe("3.1.0");
    const create = spec.paths["/ledgers"].post;
    expect(JSON.stringify(create.requestBody)).toContain("currency");
    expect(
      spec.paths["/ledgers/{ledgerId}/transactions"].get.parameters.map(
        (p) => p.name,
      ),
    ).toEqual(expect.arrayContaining(["ledgerId", "from", "limit"]));
    expect(
      spec.paths["/ledgers/{ledgerId}/accounts/reconcile"].post.requestBody,
    ).toBeDefined();
    expect(spec.paths["/backups/safety"].get).toBeDefined();
    // Quick hide: every operation can answer 423 while the app is hidden.
    expect(
      Object.keys(
        (
          spec.paths["/ledgers"].get as unknown as {
            responses: Record<string, unknown>;
          }
        ).responses,
      ),
    ).toContain("423");
    expect(
      JSON.stringify(
        spec.paths["/backups/safety/{safetyId}/restore"].post.requestBody,
      ),
    ).toContain("continue_without_safety_copy");
    expect(
      JSON.stringify(
        spec.paths["/backups/safety/{safetyId}"].delete.requestBody,
      ),
    ).toContain("confirm_delete");
    expect(
      JSON.stringify(spec.paths["/backups/import"].post.requestBody),
    ).toContain("continue_without_safety_copy");
    expect(Object.keys(spec.paths).length).toBeGreaterThan(50);
  });
});

describe("input hardening", () => {
  beforeEach(clearAll);

  const transaction = {
    date: "2026-03-01",
    amount: -10,
    account: "Checking",
    vendor: "Shop",
    category: "Food",
  };

  it.each(["2026-02-30", "2026-13-01", "1", "03/04/2026", "garbage"])(
    "rejects %s as a date instead of storing it verbatim",
    async (date) => {
      const ledger = await createLedger();
      const res = await call("POST", `/ledgers/${ledger.id}/transactions`, {
        ...transaction,
        date,
      });
      expect(res.status).toBe(400);
      const list = await ok<{ total: number }>(
        call("GET", `/ledgers/${ledger.id}/transactions`),
      );
      expect(list.total).toBe(0);
    },
  );

  it("still accepts plain dates and full timestamps", async () => {
    const ledger = await createLedger();
    for (const date of ["2026-02-28", "2024-02-29", "2026-03-01T10:30:00Z"]) {
      await ok(
        call("POST", `/ledgers/${ledger.id}/transactions`, {
          ...transaction,
          date,
        }),
        201,
      );
    }
  });

  it("rejects a garbage from/to filter instead of silently matching nothing", async () => {
    const ledger = await createLedger();
    const res = await call(
      "GET",
      `/ledgers/${ledger.id}/transactions`,
      undefined,
      { from: "garbage" },
    );
    expect(res.status).toBe(400);
  });

  it.each(["0d", "00w", "0m", "0y"])(
    "rejects the zero-length frequency %s, which would hang the scheduler",
    async (frequency) => {
      const ledger = await createLedger();
      const res = await call(
        "POST",
        `/ledgers/${ledger.id}/scheduled-transactions`,
        { ...transaction, frequency },
      );
      expect(res.status).toBe(400);
    },
  );

  it("accepts positive custom frequencies", async () => {
    const ledger = await createLedger();
    for (const frequency of ["1d", "2w", "10m", "3y"]) {
      await ok(
        call("POST", `/ledgers/${ledger.id}/scheduled-transactions`, {
          ...transaction,
          frequency,
        }),
        201,
      );
    }
  });

  it("rejects a schedule or budget that ends before it starts", async () => {
    const ledger = await createLedger();
    const schedule = await call(
      "POST",
      `/ledgers/${ledger.id}/scheduled-transactions`,
      {
        ...transaction,
        date: "2026-04-01",
        frequency: "Monthly",
        end_date: "2020-01-01",
      },
    );
    expect(schedule.status).toBe(400);

    await call("POST", `/ledgers/${ledger.id}/transactions`, transaction);
    const budget = await call("POST", `/ledgers/${ledger.id}/budgets`, {
      category: "Food",
      target_amount: 100,
      start_date: "2026-05-01",
      end_date: "2026-01-01",
    });
    expect(budget.status).toBe(400);
  });

  it("normalises currency codes and rejects malformed ones", async () => {
    const ledger = await createLedger();
    const lower = await ok<{ currency: string }>(
      call("POST", `/ledgers/${ledger.id}/accounts`, {
        name: "Euro account",
        currency: "eur",
      }),
      201,
    );
    expect(lower.currency).toBe("EUR");
    for (const currency of ["NOPE", "E1", ""]) {
      const res = await call("POST", "/ledgers", {
        name: `Bad ${currency}`,
        currency,
      });
      expect(res.status).toBe(400);
    }
  });
});

describe("transfer legs", () => {
  beforeEach(clearAll);

  const setup = async (secondCurrency = "USD") => {
    const ledger = await createLedger();
    const base = `/ledgers/${ledger.id}`;
    await ok(
      call("POST", `${base}/accounts`, { name: "Checking", currency: "USD" }),
      201,
    );
    await ok(
      call("POST", `${base}/accounts`, {
        name: "Savings",
        currency: secondCurrency,
      }),
      201,
    );
    return base;
  };

  const transfer = (base: string, extra: object = {}) =>
    ok<{
      outgoing: { id: string; transfer_id: string };
      incoming: { id: string };
    }>(
      call("POST", `${base}/transactions/transfer`, {
        from_account: "Checking",
        to_account: "Savings",
        amount: 40,
        date: "2026-03-03",
        ...extra,
      }),
      201,
    );

  it("mirrors an edit of one leg onto the other, swapping account and vendor", async () => {
    const base = await setup();
    const t = await transfer(base);
    await ok(
      call("PATCH", `${base}/transactions/${t.outgoing.id}`, {
        amount: -75,
        date: "2026-03-05",
        remarks: "rent top-up",
      }),
    );
    const other = await ok<Entity>(
      call("GET", `${base}/transactions/${t.incoming.id}`),
    );
    expect(other).toMatchObject({
      amount: 75,
      date: "2026-03-05T12:00:00",
      remarks: "rent top-up",
      account: "Savings",
      vendor: "Checking",
    });
  });

  it("keeps the other leg's account when the payee is not an account", async () => {
    const base = await setup();
    const ledgerId = base.split("/")[2];
    const ids: string[] = [];
    for (const [account, amount] of [
      ["Checking", -5],
      ["Savings", 5],
    ] as const) {
      const added = await dataProvider.addTransaction({
        user_id: ledgerId,
        date: "2026-03-03",
        amount,
        currency: "USD",
        account,
        vendor: "Rent",
        category: "Home",
      });
      ids.push(added.id);
    }
    await dataProvider.linkTransactionsAsTransfer(ids[0], ids[1]);
    await ok(
      call("PATCH", `${base}/transactions/${ids[0]}`, { remarks: "note" }),
    );
    expect(
      await ok<Entity>(call("GET", `${base}/transactions/${ids[1]}`)),
    ).toMatchObject({ account: "Savings", vendor: "Rent", amount: 5 });
  });

  it("moves the other leg when the payee changes to another account", async () => {
    const base = await setup();
    await ok(
      call("POST", `${base}/accounts`, { name: "Cash", currency: "USD" }),
      201,
    );
    const t = await transfer(base);
    await ok(
      call("PATCH", `${base}/transactions/${t.outgoing.id}`, {
        vendor: "Cash",
      }),
    );
    expect(
      await ok<Entity>(call("GET", `${base}/transactions/${t.incoming.id}`)),
    ).toMatchObject({ account: "Cash", vendor: "Checking" });
  });

  it("leaves the other leg's amount alone when the currencies differ", async () => {
    const base = await setup("EUR");
    const t = await transfer(base, { to_amount: 37 });
    await ok(
      call("PATCH", `${base}/transactions/${t.outgoing.id}`, { amount: -50 }),
    );
    const other = await ok<Entity>(
      call("GET", `${base}/transactions/${t.incoming.id}`),
    );
    expect(other.amount).toBe(37);
  });

  it("deletes both legs when one is deleted", async () => {
    const base = await setup();
    const t = await transfer(base);
    await ok(call("DELETE", `${base}/transactions/${t.incoming.id}`), 204);
    const list = await ok<{ total: number }>(
      call("GET", `${base}/transactions`),
    );
    expect(list.total).toBe(0);
  });

  it("still deletes a plain transaction on its own", async () => {
    const base = await setup();
    await transfer(base);
    const lone = await ok<Entity>(
      call("POST", `${base}/transactions`, {
        date: "2026-03-04",
        amount: -5,
        account: "Checking",
        vendor: "Cafe",
        category: "Food",
      }),
      201,
    );
    await ok(call("DELETE", `${base}/transactions/${lone.id}`), 204);
    const list = await ok<{ total: number }>(
      call("GET", `${base}/transactions`),
    );
    expect(list.total).toBe(2);
  });

  it("rejects a to_amount that unbalances a same-currency transfer", async () => {
    const base = await setup();
    const res = await call("POST", `${base}/transactions/transfer`, {
      from_account: "Checking",
      to_account: "Savings",
      amount: 10,
      to_amount: 5,
      date: "2026-03-03",
    });
    expect(res.status).toBe(400);
  });
});

describe("import options", () => {
  beforeEach(clearAll);

  const HEADER =
    "Date;Account;Vendor;Category;Amount;Remarks;Currency;Frequency;End Date";
  const csv = (vendor: string) =>
    `${HEADER}\n02/03/2026;Bank;${vendor};Food;-5;;USD;None;`;

  const seeded = async () => {
    const ledger = await createLedger();
    const path = `/ledgers/${ledger.id}/transactions/import`;
    await ok(call("POST", path, { csv: csv("Old shop") }), 201);
    return { ledger, path };
  };
  const vendors = async (ledgerId: string) =>
    (await dataProvider.getTransactions(ledgerId)).map((t) => t.vendor).sort();

  it("keeps appending by default", async () => {
    const { ledger, path } = await seeded();
    await ok(call("POST", path, { csv: csv("New shop") }), 201);
    expect(await vendors(ledger.id)).toEqual(["New shop", "Old shop"]);
  });

  it("needs confirm_delete to replace or tidy", async () => {
    const { ledger, path } = await seeded();
    for (const option of [{ mode: "replace" }, { remove_unused: true }]) {
      const res = await call("POST", path, {
        csv: csv("New shop"),
        ...option,
      });
      expect(res.status).toBe(400);
    }
    expect(await vendors(ledger.id)).toEqual(["Old shop"]);
  });

  it("previews, then replaces and tidies", async () => {
    const { ledger, path } = await seeded();
    const body = {
      csv: csv("New shop"),
      mode: "replace",
      remove_unused: true,
    };

    const preview = await ok(call("POST", path, { ...body, dry_run: true }));
    expect(preview).toMatchObject({
      would_remove_transactions: 1,
      would_tidy: { vendors: ["Old shop"] },
    });
    expect(await vendors(ledger.id)).toEqual(["Old shop"]);

    const done = await ok(
      call("POST", path, { ...body, confirm_delete: true }),
      201,
    );
    expect(done).toMatchObject({ tidied: { vendors: ["Old shop"] } });
    expect(await vendors(ledger.id)).toEqual(["New shop"]);
  });

  it("previews the tidy-up as it will be after replacing", async () => {
    const { ledger, path } = await seeded();
    await dataProvider.addScheduledTransaction({
      user_id: ledger.id,
      date: "2030-01-01",
      amount: -1,
      currency: "USD",
      account: "Bank",
      vendor: "Old shop",
      category: "Food",
      frequency: "Monthly",
    });
    const body = {
      csv: csv("New shop"),
      mode: "replace",
      remove_unused: true,
    };

    const preview = await ok(call("POST", path, { ...body, dry_run: true }));

    expect(preview).toMatchObject({
      would_tidy: { vendors: ["Old shop"], schedules_ended: 1 },
    });
    expect(await vendors(ledger.id)).toEqual(["Old shop"]);
    const done = await ok<{ tidied: unknown }>(
      call("POST", path, { ...body, confirm_delete: true }),
      201,
    );
    expect(done.tidied).toEqual(
      (preview as { would_tidy: unknown }).would_tidy,
    );
  });

  it("removes nothing when replace has no valid row", async () => {
    const { ledger, path } = await seeded();
    const res = await call("POST", path, {
      csv: `${HEADER}\nnot a date;;;;x;;;None;`,
      mode: "replace",
      confirm_delete: true,
    });
    expect(res.status).toBe(400);
    expect(await vendors(ledger.id)).toEqual(["Old shop"]);
  });

  it("adds a backup beside the existing ledgers", async () => {
    const { ledger } = await seeded();
    const content = (await call("GET", "/backups/export")).file!.content;
    const { name } = (await dataProvider.getLedgers())[0];

    const res = await ok<{ ledgers_added: { name: string }[] }>(
      call("POST", "/backups/import", { content, mode: "add" }),
    );

    expect(res.ledgers_added.map((l) => l.name)).toEqual([`${name} (01)`]);
    expect(await dataProvider.getLedgers()).toHaveLength(2);
    expect(await vendors(ledger.id)).toEqual(["Old shop"]);
  });

  it("tidies an added backup when asked", async () => {
    const { ledger } = await seeded();
    await dataProvider.ensurePayeeExists("Gym", false, ledger.id);
    const content = (await call("GET", "/backups/export")).file!.content;

    const res = await ok<{ tidied: { vendors: string[] }[] }>(
      call("POST", "/backups/import", {
        content,
        mode: "add",
        remove_unused: true,
      }),
    );

    expect(res.tidied[0].vendors).toEqual(["Gym"]);
    expect(await dataProvider.getVendorByName("Gym", ledger.id)).toBeDefined();
  });

  it("reports a failed tidy-up without failing the add", async () => {
    await seeded();
    const content = (await call("GET", "/backups/export")).file!.content;
    const failure = vi
      .spyOn(dataProvider, "removeUnusedEntities")
      .mockRejectedValueOnce(new Error("locked"));

    const res = await ok(
      call("POST", "/backups/import", {
        content,
        mode: "add",
        remove_unused: true,
      }),
    );

    expect(res).toMatchObject({ restored: true, tidy_failed: true });
    failure.mockRestore();
  });

  it("rejects add into a ledger, and replace without confirmation", async () => {
    const { ledger } = await seeded();
    const content = (await call("GET", "/backups/export")).file!.content;

    const intoLedger = await call("POST", "/backups/import", {
      content,
      mode: "add",
      ledger_id: ledger.id,
    });
    expect(intoLedger.status).toBe(400);
    const unconfirmed = await call("POST", "/backups/import", {
      content,
      mode: "replace",
    });
    expect(unconfirmed.status).toBe(400);
  });
});

describe("change history", () => {
  beforeEach(clearAll);

  interface Run {
    id: string;
    action: string;
    outcome: string;
    rows?: unknown[];
    transaction_count: number;
  }
  const history = async (ledgerId: string) =>
    (await ok<{ items: Run[] }>(call("GET", `/ledgers/${ledgerId}/history`)))
      .items;

  const add = (ledgerId: string, body: Record<string, unknown>) =>
    ok(
      call("POST", `/ledgers/${ledgerId}/transactions`, {
        date: "2020-04-06",
        account: "Bank",
        vendor: "Shop",
        category: "Uncategorized",
        amount: -7,
        ...body,
      }),
      201,
    );

  it("records bulk changes, and nothing on a dry run", async () => {
    const ledger = await createLedger();
    await add(ledger.id, { vendor: "Starbucks", category: "Coffee" });
    await add(ledger.id, { vendor: "Starbucks" });
    await add(ledger.id, { amount: -5 });
    await add(ledger.id, { amount: 5, account: "Savings" });
    const base = `/ledgers/${ledger.id}/transactions`;

    await ok(call("POST", `${base}/categorize-missing`, { dry_run: true }));
    await ok(call("POST", `${base}/detect-transfers`, { dry_run: true }));
    expect(await history(ledger.id)).toEqual([]);

    await ok(call("POST", `${base}/categorize-missing`, {}));
    await ok(call("POST", `${base}/detect-transfers`, {}));
    for (let copy = 0; copy < 2; copy++) {
      await dataProvider.addTransaction({
        user_id: ledger.id,
        date: "2020-05-01",
        amount: -9,
        currency: "USD",
        account: "Bank",
        vendor: "Twice",
        category: "Food",
        recurrence_id: "r1",
      });
    }
    await ok(
      call("POST", `${base}/cleanup-duplicates`, { confirm_delete: true }),
    );
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions/import`, {
        csv: "Date;Account;Vendor;Category;Sub Category;Amount;Remarks;Currency;Frequency;End Date\n01/04/2020;Bank;New;Food;;-3;;USD;;\n",
      }),
      201,
    );

    const items = await history(ledger.id);
    expect(items.map((run) => run.action)).toEqual([
      "csv_import",
      "cleanup_duplicates",
      "link_transfers",
      "categorize",
    ]);
    expect(items.every((run) => run.outcome === "changed")).toBe(true);
    expect(items[0].transaction_count).toBeGreaterThan(0);
    expect(items[0]).not.toHaveProperty("rows");

    const run = await ok<Run>(
      call("GET", `/ledgers/${ledger.id}/history/${items[3].id}`),
    );
    expect(run.rows).toHaveLength(1);
  });

  it("answers 404 for an unknown ledger or another ledger's run", async () => {
    const ledger = await createLedger();
    const other = await createLedger();
    const run = await dataProvider.saveChangeRun({
      ledger_id: ledger.id,
      action: "categorize",
      outcome: "changed",
      rows: [],
      removed_count: 0,
      undoable: false,
    });
    expect((await call("GET", "/ledgers/nope/history")).status).toBe(404);
    expect(
      (await call("GET", `/ledgers/${other.id}/history/${run.id}`)).status,
    ).toBe(404);
  });
});

describe("duplicates on import and clearing transactions", () => {
  beforeEach(clearAll);

  const csv =
    "Date;Account;Vendor;Category;Amount;Remarks;Currency;Frequency;End Date\n12/11/2026;Checking;Shop;Food;-5;;USD;;\n13/11/2026;Checking;Cafe;Food;-3;;USD;;\n";
  const total = async (ledgerId: string) =>
    (
      await ok<{ total: number }>(
        call("GET", `/ledgers/${ledgerId}/transactions`),
      )
    ).total;
  const seeded = async () => {
    const ledger = await createLedger();
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions/import`, { csv }),
      201,
    );
    return ledger;
  };

  it("reports and skips rows the ledger already has", async () => {
    const ledger = await seeded();
    const url = `/ledgers/${ledger.id}/transactions/import`;
    const more = `${csv}14/11/2026;Checking;Bakery;Food;-2;;USD;;\n`;

    expect(
      await ok(call("POST", url, { csv: more, dry_run: true })),
    ).toMatchObject({ possible_duplicates: 2 });
    expect(
      await ok(call("POST", url, { csv: more, skip_duplicates: true }), 201),
    ).toMatchObject({ imported: 1, skipped_duplicates: 2 });
    expect(await total(ledger.id)).toBe(3);
  });

  it("previews, then clears only with confirmation", async () => {
    const ledger = await seeded();
    const url = `/ledgers/${ledger.id}/transactions/clear`;

    expect(await ok(call("POST", url, { dry_run: true }))).toMatchObject({
      dry_run: true,
      would_delete: 2,
    });
    expect((await call("POST", url, {})).status).toBe(400);
    expect((await call("POST", url, { confirm_delet: true })).status).toBe(400);
    expect(await total(ledger.id)).toBe(2);

    expect(await ok(call("POST", url, { confirm_delete: true }))).toMatchObject(
      {
        deleted: 2,
      },
    );
    expect(await total(ledger.id)).toBe(0);
    const copies = await dataProvider.listSafetyBackups();
    expect(copies[0].reason).toBe("delete_all");
    const history = await dataProvider.listChangeRuns(ledger.id);
    expect(history[0]).toMatchObject({
      action: "delete_all",
      removed_count: 2,
    });
  });

  it("leaves other ledgers alone and 404s an unknown one", async () => {
    const first = await seeded();
    const second = await seeded();
    await ok(
      call("POST", `/ledgers/${first.id}/transactions/clear`, {
        confirm_delete: true,
      }),
    );
    expect(await total(second.id)).toBe(2);
    expect(
      (await call("POST", "/ledgers/nope/transactions/clear", {})).status,
    ).toBe(404);
  });
});

describe("transaction import and transfer linking", () => {
  beforeEach(clearAll);

  const csv =
    "Date;Account;Vendor;Category;Amount;Remarks;Currency;Frequency;End Date\n12/11/2026;Checking;Savings;Loans;-50;;USD;;\n12/11/2026;Savings;Checking;Loans;50;;USD;;\n";
  const imported = async (extra: Record<string, unknown>) => {
    const ledger = await createLedger();
    const result = await ok(
      call("POST", `/ledgers/${ledger.id}/transactions/import`, {
        csv,
        ...extra,
      }),
      201,
    );
    const rows = await dataProvider.getTransactions(ledger.id);
    return { result, categories: rows.map((r) => r.category) };
  };

  it("keeps the file's categories unless linking is asked for", async () => {
    const { result, categories } = await imported({});
    expect(result).toMatchObject({ linked_transfers: 0 });
    expect(categories).toEqual(["Loans", "Loans"]);
  });

  it("links pairs when asked", async () => {
    const { result, categories } = await imported({
      detect_transfers: true,
      keep_categories: false,
    });
    expect(result).toMatchObject({ linked_transfers: 1 });
    expect(categories).toEqual(["Transfer", "Transfer"]);
  });
});

describe("keeping categories when linking", () => {
  beforeEach(clearAll);

  const linked = async (body: Record<string, unknown>) => {
    const ledger = await createLedger();
    for (const [amount, account, vendor] of [
      [-50, "Checking", "Savings"],
      [50, "Savings", "Checking"],
    ] as const) {
      await dataProvider.addTransaction({
        user_id: ledger.id,
        date: "2020-01-10",
        amount,
        currency: "USD",
        account,
        vendor,
        category: "Loans",
      });
    }
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions/detect-transfers`, body),
    );
    return (await dataProvider.getTransactions(ledger.id)).map(
      (t) => [Boolean(t.transfer_id), t.category] as const,
    );
  };

  it("keeps them by default and replaces them when asked", async () => {
    expect(await linked({})).toEqual([
      [true, "Loans"],
      [true, "Loans"],
    ]);
    expect(await linked({ keep_categories: false })).toEqual([
      [true, "Transfer"],
      [true, "Transfer"],
    ]);
  });
});

describe("transaction attachments", () => {
  beforeEach(clearAll);

  const pdf = "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n";
  const pdfBase64 = btoa(pdf);

  const setup = async () => {
    const ledger = await createLedger();
    const tx = await ok<Entity>(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2020-05-01",
        amount: -12,
        account: "Bank",
        vendor: "Bakery",
        category: "Food",
      }),
      201,
    );
    return {
      ledger,
      tx,
      path: `/ledgers/${ledger.id}/transactions/${tx.id}/attachment`,
    };
  };

  it("attaches, downloads, replaces and removes a bill", async () => {
    const { ledger, tx, path } = await setup();
    const info = await ok<Entity>(
      call("PUT", path, { file_name: "bill.pdf", content_base64: pdfBase64 }),
      201,
    );
    expect(info).toMatchObject({
      transaction_id: tx.id,
      file_name: "bill.pdf",
      mime_type: "application/pdf",
      size_bytes: pdf.length,
      also_attached_to: [],
    });
    expect(info).not.toHaveProperty("data");

    const one = await ok<Entity>(
      call("GET", `/ledgers/${ledger.id}/transactions/${tx.id}`),
    );
    expect(one.has_attachment).toBe(true);

    const file = await call("GET", path);
    expect(file.status).toBe(200);
    expect(file.file).toMatchObject({
      contentType: "application/pdf",
      filename: "bill.pdf",
      encoding: "base64",
    });
    expect(atob(file.file!.content)).toBe(pdf);

    const details = await ok<Entity>(
      call("GET", path, undefined, { format: "json" }),
    );
    expect(details).toMatchObject({
      file_name: "bill.pdf",
      sha256: info.sha256,
    });
    expect((await call("GET", path, undefined, { format: "xml" })).status).toBe(
      400,
    );

    // A second upload replaces the first; the same file elsewhere is reported.
    const other = await ok<Entity>(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2020-05-02",
        amount: -5,
        account: "Bank",
        vendor: "Cafe",
        category: "Food",
      }),
      201,
    );
    const again = await ok<Entity>(
      call("PUT", `/ledgers/${ledger.id}/transactions/${other.id}/attachment`, {
        file_name: "copy.pdf",
        content_base64: pdfBase64,
      }),
      201,
    );
    expect(again.also_attached_to).toEqual([tx.id]);
    await ok(
      call("PUT", path, { file_name: "new.pdf", content_base64: pdfBase64 }),
      201,
    );
    expect((await dataProvider.getAttachment(tx.id))?.file_name).toBe(
      "new.pdf",
    );

    expect((await call("DELETE", path, {})).status).toBe(400);
    expect((await call("DELETE", path, { confirm_delete: true })).status).toBe(
      204,
    );
    expect(await dataProvider.getAttachment(tx.id)).toBeUndefined();
    expect((await call("DELETE", path, { confirm_delete: true })).status).toBe(
      404,
    );
    expect((await call("GET", path)).status).toBe(404);
  });

  it("refuses bad uploads", async () => {
    const { ledger, path } = await setup();
    const put = (body: unknown) => call("PUT", path, body);
    expect((await put({ file_name: "bill.pdf" })).status).toBe(400);
    expect(
      (await put({ file_name: "bill.pdf", content_base64: "%%%" })).status,
    ).toBe(400);
    expect(
      (await put({ file_name: "notes.txt", content_base64: btoa("hello") }))
        .status,
    ).toBe(400);
    // A ".pdf" that is not a PDF.
    expect(
      (
        await put({
          file_name: "bill.pdf",
          content_base64: btoa("hello world"),
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await put({
          file_name: "bill.pdf",
          content_base64: pdfBase64,
          extra: 1,
        })
      ).status,
    ).toBe(400);
    const big = await put({
      file_name: "big.pdf",
      content_base64: "A".repeat(Math.ceil((26 * 1024 * 1024 * 4) / 3)),
    });
    expect(big.status).toBe(413);
    expect(
      (
        await call(
          "PUT",
          `/ledgers/${ledger.id}/transactions/nope/attachment`,
          { file_name: "bill.pdf", content_base64: pdfBase64 },
        )
      ).status,
    ).toBe(404);
  });

  it("keeps another ledger's transaction out of reach", async () => {
    const { tx } = await setup();
    const other = await createLedger();
    const res = await call(
      "PUT",
      `/ledgers/${other.id}/transactions/${tx.id}/attachment`,
      { file_name: "bill.pdf", content_base64: pdfBase64 },
    );
    expect(res.status).toBe(404);
  });
});

describe("attachment upload size", () => {
  beforeEach(clearAll);

  it("measures base64 without its line breaks or data-URL prefix", async () => {
    const ledger = await createLedger();
    const tx = await ok<Entity>(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2020-05-01",
        amount: -1,
        account: "Bank",
        vendor: "Shop",
        category: "Food",
      }),
      201,
    );
    // Just under 25 MB once decoded, but over it with a line break every 4 chars.
    const chars = Math.floor(((25 * 1024 * 1024 - 1024) * 4) / 3 / 4) * 4;
    const wrapped = "data:application/pdf;base64," + "AAAA\n".repeat(chars / 4);
    const res = await call(
      "PUT",
      `/ledgers/${ledger.id}/transactions/${tx.id}/attachment`,
      { file_name: "big.pdf", content_base64: wrapped },
    );
    // Not refused as too large: refused only because it is not a real PDF.
    expect(res.status).toBe(400);
  });
});

describe("reading bills", () => {
  beforeEach(clearAll);

  // A one-page PDF with real text: a label row and a total row.
  const textPdf = (lines: string[]) => {
    const stream = lines
      .map((line, i) => `BT /F1 12 Tf 50 ${700 - i * 20} Td (${line}) Tj ET`)
      .join("\n");
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ];
    let body = "%PDF-1.4\n";
    const offsets: number[] = [];
    objects.forEach((object, i) => {
      offsets.push(body.length);
      body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xref = body.length;
    body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    body += offsets
      .map((o) => `${String(o).padStart(10, "0")} 00000 n \n`)
      .join("");
    body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return btoa(body);
  };

  it("reads date, payee and amount without saving anything", async () => {
    const ledger = await createLedger();
    const res = await ok<Record<string, unknown>>(
      call("POST", `/ledgers/${ledger.id}/bills/read`, {
        file_name: "receipt.pdf",
        content_base64: textPdf([
          "Corner Bakery",
          "Date 2026-03-14",
          "Bread 3.20",
          "Total EUR 12.50",
        ]),
        include_text: true,
      }),
    );
    expect(res).toMatchObject({
      date: "2026-03-14",
      payee: "Corner Bakery",
      amount: 12.5,
      needs_check: false,
      source: "device",
    });
    expect(res.text).toContain("Total EUR 12.50");
    const list = await ok<{ data: unknown[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`),
    );
    expect(list.data).toHaveLength(0);
  });

  it("refuses files that are not bills and unknown fields", async () => {
    const ledger = await createLedger();
    const read = (body: unknown) =>
      call("POST", `/ledgers/${ledger.id}/bills/read`, body);
    expect(
      (await read({ file_name: "a.txt", content_base64: btoa("hi") })).status,
    ).toBe(400);
    expect(
      (await read({ file_name: "a.pdf", content_base64: textPdf(["x"]), x: 1 }))
        .status,
    ).toBe(400);
    expect(
      (
        await call("POST", `/ledgers/nope/bills/read`, {
          file_name: "a.pdf",
          content_base64: textPdf(["x"]),
        })
      ).status,
    ).toBe(404);
  });

  it("needs a configured AI provider for use_ai", async () => {
    const ledger = await createLedger();
    const res = await call("POST", `/ledgers/${ledger.id}/bills/read`, {
      file_name: "unclear.pdf",
      content_base64: textPdf(["Thank you for your visit today"]),
      use_ai: true,
    });
    expect(res.status).toBe(400);
    expect((res.body as { error: { code: string } }).error.code).toBe(
      "ai_not_configured",
    );
  });
});

describe("importing bank statements", () => {
  beforeEach(clearAll);

  /** A statement PDF: [text, x, y] pieces; `lock` adds a password. */
  const statementPdf = (cells: [string, number, number][], lock?: string) => {
    const stream = cells
      .map(([text, x, y]) => `BT /F1 9 Tf ${x} ${y} Td (${text}) Tj ET`)
      .join("\n");
    return btoa(
      `%PDF-1.4\n${lock ? `%PASSWORD:${lock}\n` : ""}stream\n${stream}\nendstream\n%%EOF\n`,
    );
  };
  const statement = (lock?: string) =>
    statementPdf(
      [
        ["Date", 20, 700],
        ["Description", 100, 700],
        ["Withdrawal", 300, 700],
        ["Deposit", 360, 700],
        ["Balance", 420, 700],
        ["01/03/2026", 20, 680],
        ["Opening balance", 100, 680],
        ["1,000.00", 420, 680],
        ["02/03/2026", 20, 660],
        ["Card payment Green Grocer", 100, 660],
        ["42.50", 300, 660],
        ["957.50", 420, 660],
        ["15/03/2026", 20, 640],
        ["Salary Example Ltd", 100, 640],
        ["2,000.00", 360, 640],
        ["2,957.50", 420, 640],
      ],
      lock,
    );

  const setUp = async (type = "Checking") => {
    const ledger = await createLedger("EUR");
    await ok(
      call("POST", `/ledgers/${ledger.id}/accounts`, {
        name: "Current",
        currency: "EUR",
        starting_balance: 0,
        type,
      }),
      201,
    );
    return ledger;
  };

  it("previews with dry_run, then adds the rows not already entered", async () => {
    const ledger = await setUp();
    const path = `/ledgers/${ledger.id}/statements/import`;
    await ok(
      call("POST", `/ledgers/${ledger.id}/transactions`, {
        date: "2026-03-02",
        vendor: "Green Grocer",
        amount: -42.5,
        account: "Current",
        category: "Uncategorized",
      }),
      201,
    );
    const preview = await ok<Record<string, unknown>>(
      call("POST", path, {
        file_name: "march.pdf",
        content_base64: statement(),
        account: "Current",
        dry_run: true,
      }),
    );
    expect(preview).toMatchObject({
      found: 2,
      would_add: 1,
      added: 0,
      skipped_already_in_account: 1,
    });
    expect(preview.rows).toEqual([
      expect.objectContaining({
        date: "2026-03-02",
        amount: -42.5,
        already_in_account: true,
      }),
      expect.objectContaining({
        date: "2026-03-15",
        payee: "Salary Example Ltd",
        amount: 2000,
        already_in_account: false,
        needs_check: false,
        check_reasons: [],
      }),
    ]);
    const before = await ok<{ data: unknown[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`),
    );
    expect(before.data).toHaveLength(1);

    const done = await ok<Record<string, unknown>>(
      call("POST", path, {
        file_name: "march.pdf",
        content_base64: statement(),
        account: "Current",
      }),
    );
    expect(done).toMatchObject({ added: 1 });
    const after = await ok<{ data: { vendor: string; amount: number }[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`),
    );
    expect(after.data.map((t) => [t.vendor, t.amount])).toContainEqual([
      "Salary Example Ltd",
      2000,
    ]);
  });

  it("files every row under a category and sub-category", async () => {
    const ledger = await setUp();
    await ok(
      call("POST", `/ledgers/${ledger.id}/categories`, {
        name: "Food",
        sub_categories: ["Groceries"],
      }),
      201,
    );
    const done = await ok<{ added: number; sub_category: string }>(
      call("POST", `/ledgers/${ledger.id}/statements/import`, {
        file_name: "march.pdf",
        content_base64: statement(),
        account: "Current",
        category: "Food",
        sub_category: "Groceries",
      }),
    );
    expect(done.sub_category).toBe("Groceries");
    expect(done.added).toBeGreaterThan(0);
    const after = await ok<{ data: { sub_category: string }[] }>(
      call("GET", `/ledgers/${ledger.id}/transactions`),
    );
    expect(after.data.every((t) => t.sub_category === "Groceries")).toBe(true);
  });

  it("asks for the password of a protected PDF", async () => {
    const ledger = await setUp();
    const send = (password?: string) =>
      call("POST", `/ledgers/${ledger.id}/statements/import`, {
        file_name: "locked.pdf",
        content_base64: statement("demo1234"),
        account: "Current",
        dry_run: true,
        ...(password && { password }),
      });
    const missing = await send();
    expect(missing.status).toBe(400);
    expect((missing.body as { error: { code: string } }).error.code).toBe(
      "password_needed",
    );
    const wrong = await send("nope");
    expect((wrong.body as { error: { code: string } }).error.code).toBe(
      "wrong_password",
    );
    expect((await ok(send("demo1234"))).found).toBe(2);
  });

  it("reads a rising balance as spending on a credit card", async () => {
    const ledger = await setUp("Credit Card");
    const res = await ok<{ rows: { amount: number }[] }>(
      call("POST", `/ledgers/${ledger.id}/statements/import`, {
        file_name: "card.pdf",
        content_base64: statementPdf([
          ["Date", 20, 700],
          ["Amount", 300, 700],
          ["Balance", 420, 700],
          ["01/03/2026", 20, 680],
          ["Opening balance", 100, 680],
          ["0.00", 300, 680],
          ["0.00", 420, 680],
          ["14/03/2026", 20, 660],
          ["Book Nook", 100, 660],
          ["12.00", 300, 660],
          ["12.00", 420, 660],
        ]),
        account: "Current",
        dry_run: true,
      }),
    );
    expect(res.rows.map((r) => r.amount)).toEqual([-12]);
  });

  it("refuses unknown accounts and categories, non-PDFs and unknown fields", async () => {
    const ledger = await setUp();
    const send = (extra: Record<string, unknown>) =>
      call("POST", `/ledgers/${ledger.id}/statements/import`, {
        file_name: "march.pdf",
        content_base64: statement(),
        account: "Current",
        dry_run: true,
        ...extra,
      });
    expect((await send({ account: "Nope" })).status).toBe(404);
    expect((await send({ category: "Nope" })).status).toBe(404);
    // A sub-category must belong to the category it is sent with.
    expect(
      (await send({ category: "Uncategorized", sub_category: "Nope" })).status,
    ).toBe(404);
    expect((await send({ file_name: "march.csv" })).status).toBe(400);
    expect((await send({ surprise: 1 })).status).toBe(400);
    // Over the page limit is refused, never imported in part.
    const long = await send({
      content_base64: btoa(`${atob(statement())}%PAGES:140\n`),
    });
    expect(long.status).toBe(400);
    expect(JSON.stringify(long.body)).toContain("140 pages");
    expect(
      (
        await call("POST", `/ledgers/nope/statements/import`, {
          file_name: "a.pdf",
          content_base64: statement(),
          account: "Current",
        })
      ).status,
    ).toBe(404);
  });
});

describe("repeating transactions", () => {
  beforeEach(clearAll);

  const body = {
    date: new Date().toISOString().slice(0, 10),
    amount: -15,
    account: "Bank",
    vendor: "Gym",
    category: "Health",
    recurrence_frequency: "Monthly",
  };

  it("creates the linked schedule", async () => {
    const ledger = await createLedger();
    const created = await ok<Entity>(
      call("POST", `/ledgers/${ledger.id}/transactions`, body),
      201,
    );
    const schedules = await ok<Entity[]>(
      call("GET", `/ledgers/${ledger.id}/scheduled-transactions`),
    );

    expect(JSON.stringify(schedules)).toContain(String(created.recurrence_id));
  });

  it("rejects an unknown frequency and an end before the date", async () => {
    const ledger = await createLedger();
    for (const patch of [
      { recurrence_frequency: "Fortnightly" },
      { recurrence_end_date: "2000-01-01" },
    ]) {
      const response = await call(
        "POST",
        `/ledgers/${ledger.id}/transactions`,
        { ...body, ...patch },
      );
      expect(response.status).toBe(400);
    }
  });
});

describe("a ledger in a currency with three decimals", () => {
  beforeEach(clearAll);

  it("keeps the third decimal in balances, analytics, reports and budgets", async () => {
    const ledger = await createLedger("KWD");
    const at = `/ledgers/${ledger.id}`;
    const account = await ok<Entity>(
      call("POST", `${at}/accounts`, {
        name: "Main",
        currency: "KWD",
        starting_balance: 10,
      }),
      201,
    );
    await ok(call("POST", `${at}/categories`, { name: "Food" }), 201);
    await ok(
      call("POST", `${at}/budgets`, {
        category: "Food",
        target_amount: 5,
        frequency: "Monthly",
        start_date: format(new Date(), "yyyy-MM-01"),
        currency: "KWD",
      }),
      201,
    );
    for (const amount of [-1.234, -2.002])
      await ok(
        call("POST", `${at}/transactions`, {
          date: format(new Date(), "yyyy-MM-dd"),
          account: "Main",
          vendor: "Shop",
          category: "Food",
          amount,
        }),
        201,
      );

    const read = <T>(path: string) => ok<T>(call("GET", `${at}/${path}`));
    expect(await read(`accounts/${account.id}`)).toMatchObject({
      balance: 6.764,
    });
    expect(await read("analytics")).toMatchObject({
      totals: { expenses: 3.236 },
      byCategory: [{ expenses: 3.236, share: 100 }],
    });
    expect(await read("reports/income-expense")).toMatchObject({
      totalExpenses: 3.236,
    });
    expect(await read("reports/net-worth")).toMatchObject({ netWorth: 6.764 });
    expect(await read("insights")).toMatchObject({
      budgets: [{ spent: 3.236, remaining: 1.764, percentUsed: 64.72 }],
    });
    expect(
      await ok(
        call("POST", `${at}/accounts/reconcile`, {
          dry_run: true,
          adjustments: [{ account: "Main", actual_balance: 6.766 }],
        }),
      ),
    ).toMatchObject({ results: [{ difference: 0.002 }] });
  });
});
