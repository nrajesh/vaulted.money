/**
 * The made-up books behind the practice terminal on the "Command line" page.
 *
 * `practiceApi()` answers the handful of Local API requests the `vaulted`
 * commands make, from memory: nothing is stored and nothing leaves the page.
 * scripts/cli-practice.test.mjs loads the same books into the app's real API
 * and checks both give the same answers, so the practice cannot drift.
 */
const pad = (n) => String(n).padStart(2, "0");
export const dayString = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const cents = (n) => Math.round(n * 100) / 100;

const LEDGER = { id: "practice", name: "Home Budget", currency: "EUR" };

/** By name, as the app lists them. */
export const ACCOUNTS = [
  { name: "Everyday Card", type: "Credit Card", currency: "EUR", starting_balance: 0 },
  { name: "Joint Checking", type: "Checking", currency: "EUR", starting_balance: 1850 },
  { name: "Rainy Day", type: "Savings", currency: "EUR", starting_balance: 6200 },
];

/** Days before today, account, payee, category, amount. One a day, so the order is never in doubt. */
const ROWS = [
  [1, "Joint Checking", "Corner Bakery", "Food", -6.4],
  [2, "Everyday Card", "Green Basket", "Food", -58.2],
  [4, "Everyday Card", "Lantern Cinema", "Fun", -24],
  [6, "Joint Checking", "Corner Bakery", "Food", -4.5],
  [8, "Joint Checking", "Brightwater Energy", "Utilities", -92.75],
  [11, "Everyday Card", "Green Basket", "Food", -71.35],
  [13, "Joint Checking", "Maple Street Studio", "Salary", 2650],
  [16, "Joint Checking", "Harbour Rentals", "Housing", -980],
  [19, "Rainy Day", "Tidewater Bank", "Interest", 11.8],
  [23, "Everyday Card", "Pedal & Post", "Transport", -39.9],
  [27, "Joint Checking", "Corner Bakery", "Food", -8.1],
  [34, "Joint Checking", "Brightwater Energy", "Utilities", -88.1],
];

export const BUDGETS = [
  { category_name: "Food", target_amount: 400, currency: "EUR" },
  { category_name: "Utilities", target_amount: 120, currency: "EUR" },
  { category_name: "Fun", target_amount: 60, currency: "EUR" },
];

export const practiceTransactions = (now) =>
  ROWS.map(([daysAgo, account, vendor, category, amount]) => ({
    date: dayString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, 12)),
    account,
    vendor,
    category,
    amount,
    currency: "EUR",
  }));

/** IDs that look like the app's but are the same every time, so the guide can use them. */
export const practiceId = (letter, n) => {
  const start = ((n * 0x9e3779b1) >>> 4).toString(16).padStart(7, "0").slice(-7);
  return `${letter}${start}-0000-4000-8000-${String(n).padStart(12, "0")}`;
};

const isDay = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return dayString(date) === value;
};

const DATE_PROBLEM = "date: must be an ISO 8601 date (YYYY-MM-DD or full timestamp)";

/** A stand-in for `fetch` that knows the practice books. */
export function practiceApi({ now = () => new Date() } = {}) {
  const accounts = ACCOUNTS.map((account, i) => ({ id: `account-${i + 1}`, ...account }));
  let nextId = 1;
  const store = (row) => ({ id: practiceId("a", nextId++), ...row, date: `${row.date.slice(0, 10)}T12:00:00` });
  const transactions = practiceTransactions(now()).map(store);
  const budgets = BUDGETS.map((budget, i) => ({ id: practiceId("b", i + 1), frequency: "Monthly", ...budget }));

  const balance = (name) => {
    const today = dayString(now());
    return cents(
      transactions
        .filter((tx) => tx.account === name && tx.date.slice(0, 10) <= today)
        .reduce((sum, tx) => sum + tx.amount, accounts.find((a) => a.name === name).starting_balance),
    );
  };
  const spent = (category) => {
    const month = dayString(now()).slice(0, 7);
    // "|| 0" turns -0 into 0 when nothing was spent.
    return cents(-transactions.filter((tx) => tx.category === category && tx.date.startsWith(month)).reduce((sum, tx) => sum + tx.amount, 0)) || 0;
  };

  const withSpent = (budget) => ({ ...budget, spent_amount: spent(budget.category_name) });
  // Like the app, an account nobody has seen before is created.
  const ensureAccount = (name) => {
    if (accounts.some((a) => a.name === name)) return;
    accounts.push({ id: `account-${accounts.length + 1}`, name, type: "Checking", currency: "EUR", starting_balance: 0 });
  };
  /** Changing or removing one transaction or budget. */
  const change = (method, list, id, body) => {
    const place = list.findIndex((row) => row.id === id);
    if (place === -1) return problem(404, `"${id}" not found`);
    if (method === "DELETE") {
      list.splice(place, 1);
      return [204, null];
    }
    if (body.date !== undefined) {
      if (!isDay(body.date)) return problem(400, DATE_PROBLEM);
      body = { ...body, date: `${body.date}T12:00:00` };
    }
    if (body.account) ensureAccount(body.account);
    list[place] = { ...list[place], ...body };
    return [200, list === budgets ? withSpent(list[place]) : list[place]];
  };

  const problem = (status, message) => [status, { error: { code: status === 404 ? "not_found" : "bad_request", message } }];

  const answer = (method, path, query, body) => {
    if (method === "GET" && path === "/ledgers") return [200, { data: [LEDGER] }];
    if (method === "GET" && path === "/ledgers/practice/accounts") {
      return [200, { data: accounts.map((a) => ({ ...a, balance: balance(a.name) })).sort((a, b) => a.name.localeCompare(b.name)) }];
    }
    if (method === "GET" && path === "/ledgers/practice/budgets") {
      return [200, { data: budgets.map(withSpent) }];
    }
    if (path === "/ledgers/practice/transactions" && method === "GET") {
      for (const name of ["from", "to"]) {
        if (query[name] && !isDay(query[name])) return problem(400, `Query parameter "${name}" must be a date (YYYY-MM-DD)`);
      }
      const limit = Number(query.limit || 100);
      if (!Number.isFinite(limit)) return problem(400, 'Query parameter "limit" must be a number');
      const text = query.search?.toLowerCase();
      const found = transactions
        .filter((tx) => {
          const day = tx.date.slice(0, 10);
          if (query.from && day < query.from) return false;
          if (query.to && day > query.to) return false;
          if (query.account && tx.account !== query.account) return false;
          return !text || [tx.vendor, tx.category, tx.account, tx.remarks].filter(Boolean).join(" ").toLowerCase().includes(text);
        })
        .sort((a, b) => b.date.localeCompare(a.date));
      const size = Math.min(Math.max(limit, 1), 1000);
      const offset = Number(query.offset || 0);
      return [200, { data: found.slice(offset, offset + size), total: found.length, limit: size, offset }];
    }
    if (path === "/ledgers/practice/transactions" && method === "POST") {
      if (!isDay(body.date)) return problem(400, DATE_PROBLEM);
      ensureAccount(body.account);
      const saved = store({ remarks: null, ...body, currency: "EUR" });
      transactions.push(saved);
      return [201, saved];
    }
    const [, kind, id] = /^\/ledgers\/practice\/(transactions|budgets)\/([^/]+)$/.exec(path) ?? [];
    if (id && (method === "PATCH" || method === "DELETE")) return change(method, kind === "budgets" ? budgets : transactions, id, body);
    return problem(404, "The practice books cannot answer that request. The real app can: see the API reference.");
  };

  return async (url, init = {}) => {
    const path = decodeURI(url.pathname).replace(/^\/api\/v1/, "");
    const [status, body] = answer(init.method ?? "GET", path, Object.fromEntries(url.searchParams), init.body ? JSON.parse(init.body) : undefined);
    return { ok: status < 400, status, text: async () => JSON.stringify(body) };
  };
}
