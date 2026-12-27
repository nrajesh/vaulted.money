/**
 * The made-up books behind the practice terminal on the "Command line" page.
 *
 * Requests are answered by the app's real Local API code, on a database in this
 * page's memory (see ../scripts/cli/memory.mjs), so the practice cannot drift
 * from the app. Only the books themselves are made up.
 */
import "../scripts/cli/memory.mjs";
import { handleApiRequest } from "@/api/handleRequest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { idOf, practiceId } from "./practiceIds.mjs";

const pad = (n) => String(n).padStart(2, "0");
export const dayString = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const ACCOUNTS = [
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

const BUDGETS = [
  { category: "Food", target_amount: 400, currency: "EUR" },
  { category: "Utilities", target_amount: 120, currency: "EUR" },
  { category: "Fun", target_amount: 60, currency: "EUR" },
];

/** The rent comes from the first of these; the other has only dates to come. */
const SCHEDULES = [
  { account: "Joint Checking", vendor: "Harbour Rentals", category: "Housing", amount: -980, frequency: "1m" },
  { account: "Everyday Card", vendor: "Riverside Gym", category: "Fun", amount: -15, frequency: "2w" },
];

const dataProvider = new LocalDataProvider();
const call = (method, path, body, query = {}) => handleApiRequest({ method, path: `/api/v1${path}`, query, body }, { dataProvider });

const text = (value) => new TextEncoder().encode(value);
const CSV = {
  "transactions.csv": "Date;Account;Vendor;Category;Amount;Remarks;Currency;Frequency;End Date\n02/03/2026;Joint Checking;Corner Bakery;Food;-4.50;;EUR;;\n03/03/2026;Everyday Card;Green Basket;Food;-31.20;;EUR;;\n",
  "accounts.csv": "Account Name,Currency,Starting Balance,Type\nHoliday Fund,EUR,250,Savings\n",
  "vendors.csv": "Vendor Name\nQuiet Garden Centre\n",
  "categories.csv": "Category Name,Sub Category Name\nGifts,Birthdays\n",
};
const BILL = "%PDF-1.4\n% A made-up bill\n%%EOF\n";

/** The files the practice has: what a command saves joins them until "Start over". */
const files = new Map();
export const readPracticeFile = (name) => {
  const bytes = files.get(name.replace(/^\.\//, ""));
  if (!bytes) throw new Error(`the practice terminal only has ${[...files.keys()].join(", ")}. Your own terminal has all your files.`);
  return {
    toString: (encoding) => (encoding === "base64" ? btoa(String.fromCharCode(...bytes)) : new TextDecoder().decode(bytes)),
  };
};
export const writePracticeFile = (name, bytes) => {
  if (files.has(name)) throw Object.assign(new Error("It exists"), { code: "EEXIST" });
  files.set(name, bytes);
};

/** Empties the books and fills them again. */
async function fill(now) {
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
  globalThis.vaultedPractice.localStorage.clear();

  const must = async (...request) => {
    const reply = await call(...request);
    if (reply.status >= 400) throw new Error(`Practice books: ${JSON.stringify(reply.body)}`);
    return reply.file ? JSON.parse(reply.file.content) : reply.body;
  };
  const daysFromNow = (days) => dayString(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12));

  await must("PATCH", "/settings", { base_currency: "EUR", language: "en" });
  const { id: ledgerId } = await must("POST", "/ledgers", { name: "Home Budget", currency: "EUR" });
  const ledger = `/ledgers/${ledgerId}`;
  for (const account of ACCOUNTS) await must("POST", `${ledger}/accounts`, account);
  const transactions = [];
  for (const [daysAgo, account, vendor, category, amount] of ROWS) {
    transactions.push(await must("POST", `${ledger}/transactions`, { date: daysFromNow(-daysAgo), account, vendor, category, amount }));
  }
  const budgets = [];
  for (const budget of BUDGETS) budgets.push(await must("POST", `${ledger}/budgets`, budget));
  const rent = transactions.find((tx) => tx.vendor === "Harbour Rentals");
  const schedules = [];
  for (const [i, schedule] of SCHEDULES.entries()) {
    const date = i === 0 ? daysFromNow(14) : daysFromNow(5);
    schedules.push(await must("POST", `${ledger}/scheduled-transactions`, { ...schedule, date }));
  }
  await db.transactions.update(rent.id, { recurrence_id: schedules[0].id });
  // Nothing uses these two, and the first is a slip of the keyboard: they are for the clean-up.
  await must("POST", `${ledger}/vendors`, { name: "Corner Bakry" });
  await must("POST", `${ledger}/categories`, { name: "Old Hobby" });
  const named = async (kind) => (await must("GET", `${ledger}/${kind}`)).data;
  const food = (await named("categories")).find(({ name }) => name === "Food");
  await must("POST", `${ledger}/categories/${food.id}/sub-categories`, { name: "Bread" });
  await must("POST", "/ai-providers", { name: "Practice helper", type: "CUSTOM", baseUrl: "http://localhost:11434/v1" });

  // Swap the random IDs for the fixed ones, everywhere they are used.
  const fixed = new Map([[ledgerId, idOf("ledgers", "Home Budget")]]);
  const fix = (kind, rows, nameOf = ({ name }) => name) => rows.forEach((row) => fixed.set(row.id, idOf(kind, nameOf(row))));
  transactions.forEach(({ id }, i) => fixed.set(id, practiceId("a", i + 1)));
  fix("budgets", budgets, ({ category_name }) => category_name);
  fix("schedules", schedules, ({ vendor }) => vendor);
  fix("accounts", await named("accounts"));
  fix("vendors", await named("vendors"));
  const categories = await named("categories");
  fix("categories", categories);
  fix("subCategories", categories.flatMap((category) => category.sub_categories));
  fix("providers", (await must("GET", "/ai-providers")).data.filter(({ name }) => name === "Practice helper"));
  for (const table of db.tables) {
    const rows = await table.toArray();
    if (!rows.length) continue;
    const swapped = JSON.parse(JSON.stringify(rows).replace(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, (id) => fixed.get(id) ?? id));
    await table.clear();
    await table.bulkPut(swapped);
  }

  // These hold copies and files, so they come after the swap.
  const energyBill = `/ledgers/${idOf("ledgers", "Home Budget")}/transactions/${practiceId("a", 5)}/attachment`;
  await must("PUT", energyBill, { file_name: "energy.pdf", content_base64: btoa(BILL) });
  const backup = JSON.stringify((await must("GET", "/backups/export")) ?? null);
  await db.safety_backups.add({
    id: idOf("safetyCopies", "Before an import"),
    reason: "csv_import",
    entity: "transactions",
    created_at: new Date(now.getTime() - 3 * 86_400_000).toISOString(),
    ledger_count: 1,
    payload: backup,
  });
  await dataProvider.addBackupConfig({
    id: idOf("backupSchedules", "Every day"),
    frequency: 86_400_000,
    isActive: true,
    nextBackup: new Date(now.getTime() + 86_400_000).toISOString(),
  });

  files.clear();
  for (const [name, content] of Object.entries(CSV)) files.set(name, text(content));
  files.set("bill.pdf", text(BILL));
  files.set("statement.pdf", text(BILL));
  files.set("vaulted-backup.json", text(backup));
}

/** What a page cannot do. The real tool can. */
const NOT_HERE = [
  [/\/currencies\/refresh-rates$/, "The practice terminal never goes online. In your own terminal, this gets the latest rates."],
  [/\/(bills\/read|statements\/import)$/, "The practice terminal has no real bills or statements to read. In your own terminal, this reads yours."],
];

/** The app keeps one database, so one session's requests never mix with another's reset. */
let queue = Promise.resolve();

/** Fresh practice books. Resolves, once they are filled, to a stand-in for `fetch` that knows them. */
export async function practiceApi(now) {
  await (queue = queue.catch(() => undefined).then(() => fill(now)));
  return async (url, init = {}) => {
    const path = url.pathname.replace(/^\/api\/v1/, "").replace(/\/+$/, "");
    const [, notHere] = NOT_HERE.find(([pattern]) => pattern.test(path)) ?? [];
    const reply = notHere
      ? { status: 501, body: { error: { message: notHere } } }
      : await call(init.method ?? "GET", path, init.body ? JSON.parse(init.body) : undefined, Object.fromEntries(url.searchParams));
    const { content, encoding } = reply.file ?? { content: reply.body === undefined ? "" : JSON.stringify(reply.body) };
    const bytes = encoding === "base64" ? Uint8Array.from(atob(content), (char) => char.charCodeAt(0)) : text(content);
    return { ok: reply.status < 400, status: reply.status, text: async () => new TextDecoder().decode(bytes), arrayBuffer: async () => bytes.buffer };
  };
}
