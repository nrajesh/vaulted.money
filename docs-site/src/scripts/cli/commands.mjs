/** Reading and writing command lines: shared by the practice terminal, the builder and their tests. */
import { idOf, practiceId } from "../../data/practiceIds.mjs";

const ONE_AT_A_TIME =
  "The practice terminal runs one vaulted command at a time. Pipes, files and variables work in your own terminal.";

/** Splits a line into words as a shell does: quotes, backslashes and comments. Throws on anything it cannot do. */
export function splitWords(line) {
  const words = [];
  let word = null;
  let quote = null;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quote) {
      if (char === quote) quote = null;
      else if (quote === '"' && (char === "$" || char === "`")) throw new Error(ONE_AT_A_TIME);
      else if (quote === '"' && char === "\\" && '"\\$`'.includes(line[i + 1] ?? " ")) word += line[++i];
      else word += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      word ??= "";
    } else if (/\s/.test(char)) {
      if (word !== null) words.push(word);
      word = null;
    } else if (char === "#" && word === null) {
      break;
    } else if ("|<>;&$`()".includes(char)) {
      throw new Error(ONE_AT_A_TIME);
    } else if (char === "\\" && i + 1 < line.length) {
      word = (word ?? "") + line[++i];
    } else {
      word = (word ?? "") + char;
    }
  }
  if (quote) throw new Error(`A closing ${quote} is missing.`);
  if (word !== null) words.push(word);
  return words;
}

/** The commands in a code block, or null when the block is not only simple `vaulted` commands. */
export function practiceCommands(block) {
  const lines = block
    .replace(/\\\n\s*/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  if (!lines.length) return null;
  for (const line of lines) {
    try {
      if (splitWords(line)[0] !== "vaulted") return null;
    } catch {
      return null;
    }
  }
  return lines;
}

const DATE = { name: "date", label: "Date (empty is today)", type: "date" };
const AMOUNT = { name: "amount", label: "Amount (minus is money out)", required: true, number: true, value: "-45" };
const PERIOD = [
  { name: "from", label: "From", type: "date" },
  { name: "to", label: "To", type: "date" },
];
const FORMAT = { name: "format", label: "Format", choices: [["", "JSON"], ["csv", "Table (CSV)"]] };
const FREQUENCY = { name: "frequency", label: "How often", required: true, value: "Monthly", example: "Weekly, Monthly or 2w", pattern: "Daily|Weekly|Monthly|Yearly|One-time|[1-9][0-9]*[dwmy]" };
const NAME = { name: "name", label: "Name", required: true };
/** What stands between the values in a transactions CSV. */
const DELIMITER = { name: "delimiter", label: "Values are split by", choices: [["", "Semicolon ;"], [",", "Comma ,"]] };
/** A tick box that is on to begin with: nothing changes until it is off. */
const TRY_FIRST = { name: "dry_run", label: "Only show what it would do", tick: true, value: true };
const file = (value) => ({ name: "file", label: "File", required: true, value });
const id = (kind, name, label = `ID (here: ${name})`) => ({ name: "id", label, required: true, value: idOf(kind, name) });
const L = "/ledgers/:ledger";

/** One of the tool's own commands. An `argument` field goes right after it, without an option name. */
const own = (command, label, fields = []) => ({ command, label, fields });

/**
 * Something that goes through `vaulted api`. `request` is "METHOD /path"; a
 * field named in the path ({id}) fills it, the others go after "?" for GET and
 * into the JSON for the rest. `find` is the path that lists the IDs.
 */
const api = (command, label, request, fields = [], more = {}) => {
  const [method, path] = request.split(" ");
  return { command, label, method, path, fields, ...more };
};

const renameAndDelete = (what, kinds, from, gone) => [
  api(`rename ${what}`, "Rename", `PATCH ${L}/${kinds}/{id}`, [id(kinds, from), { ...NAME, label: "New name", value: `${from} 2` }], { find: `${L}/${kinds}` }),
  api(`delete ${what}`, "Delete", `DELETE ${L}/${kinds}/{id}`, [id(kinds, gone)], { find: `${L}/${kinds}` }),
];
const tidy = (kinds, gone, kept) => [
  api(`look-alike ${kinds}`, "Find look-alikes", `GET ${L}/${kinds}/duplicates`),
  api(`merge ${kinds}`, "Merge one into another", `POST ${L}/${kinds}/merge`, [
    { name: "sources", label: "This one goes", required: true, value: gone, list: true },
    { name: "target", label: "Into this one", required: true, value: kept },
  ], { warning: `This merges at once, without asking, and also deletes the schedules and budgets of the one that goes.` }),
];
const unused = (kinds) => api(`remove unused ${kinds}`, "Remove unused ones", `POST ${L}/${kinds}/cleanup`, [TRY_FIRST], { confirm: true });
const csv = (kinds) => [
  api(`export ${kinds}`, "Save as CSV", `GET ${L}/${kinds}/export`, [], { save: `my-${kinds}.csv` }),
  api(`import ${kinds}`, "Add from a CSV file", `POST ${L}/${kinds}/import`, [file(`${kinds}.csv`), TRY_FIRST]),
];
const IN_FOOD = id("categories", "Food", "Category ID (here: Food)");
const BREAD = { name: "sub_id", label: "Sub-category ID (here: Bread)", required: true, value: idOf("subCategories", "Bread") };
const report = (type, label, fields) => api(`report ${type}`, label, `GET ${L}/reports/${type}`, [...fields, FORMAT]);

/**
 * Everything the form can write: first what it is about, then what to do with
 * it. `tasks` come in one order everywhere (list, find the ID, show one,
 * create, change, delete), and `more` holds the rest. Example values fit the
 * practice books.
 */
export const GROUPS = [
  {
    name: "Ledgers",
    tasks: [
      own("ledgers", "List"),
      api("find ledger", "Find the ID", "GET /ledgers"),
      api("show ledger", "Show one", `GET ${L}`),
      { ...own("choose a ledger", "Choose which one a command uses", [{ name: "ledger", label: "Ledger (name)", required: true, value: "Home Budget" }]), run: "accounts", note: "Here with the accounts list. Add the --ledger part to any other command. You only need it when you have several ledgers." },
      api("create a ledger", "Create", "POST /ledgers", [{ ...NAME, value: "Side Business" }, { name: "currency", label: "Currency code", required: true, value: "EUR" }]),
      api("rename a ledger", "Rename", `PATCH ${L}`, [{ ...NAME, label: "New name", value: "Household" }]),
      api("delete a ledger", "Delete", `DELETE ${L}`, [], { warning: "This deletes the ledger and everything in it at once, without asking. Save a backup first." }),
    ],
    more: [],
  },
  {
    name: "Accounts",
    tasks: [
      own("accounts", "List with balances"),
      api("find account", "Find the ID", `GET ${L}/accounts`),
      api("show account", "Show one", `GET ${L}/accounts/{id}`, [id("accounts", "Everyday Card")], { find: `${L}/accounts` }),
      api("create an account", "Create", `POST ${L}/accounts`, [
        { ...NAME, value: "Holiday Fund" },
        { name: "currency", label: "Currency code", required: true, value: "EUR" },
        { name: "type", label: "Type", choices: ["Checking", "Savings", "Credit Card", "Investment", "Other"].map((type) => [type, type]), value: "Savings" },
        { name: "starting_balance", label: "Starting balance", number: true, value: "250" },
      ]),
      ...renameAndDelete("an account", "accounts", "Everyday Card", "Rainy Day"),
    ],
    more: [
      api("reconcile", "Match a balance to your bank", `POST ${L}/accounts/reconcile`, [
        { name: "account", label: "Account", required: true, value: "Joint Checking" },
        { name: "actual_balance", label: "Real balance", required: true, number: true, value: "3300" },
        TRY_FIRST,
      ], { shape: ({ account, actual_balance, ...rest }) => ({ adjustments: [{ account, actual_balance }], ...rest }) }),
      ...tidy("accounts", "Rainy Day", "Joint Checking"),
      ...csv("accounts"),
    ],
  },
  {
    name: "Payees",
    tasks: [
      api("payees", "List, with IDs", `GET ${L}/vendors`),
      api("show payee", "Show one", `GET ${L}/vendors/{id}`, [id("vendors", "Corner Bakery")], { find: `${L}/vendors` }),
      api("create a payee", "Create", `POST ${L}/vendors`, [{ ...NAME, value: "Quiet Garden Centre" }]),
      ...renameAndDelete("a payee", "vendors", "Corner Bakery", "Corner Bakry"),
    ],
    more: [
      ...tidy("vendors", "Corner Bakry", "Corner Bakery"),
      unused("vendors"),
      ...csv("vendors"),
    ],
  },
  {
    name: "Categories",
    tasks: [
      api("categories", "List, with IDs", `GET ${L}/categories`),
      api("show category", "Show one", `GET ${L}/categories/{id}`, [id("categories", "Food")], { find: `${L}/categories` }),
      api("create a category", "Create", `POST ${L}/categories`, [{ ...NAME, value: "Gifts" }, { name: "sub_categories", label: "With this sub-category", value: "Birthdays", list: true }]),
      ...renameAndDelete("a category", "categories", "Food", "Old Hobby"),
    ],
    more: [
      ...tidy("categories", "Old Hobby", "Fun"),
      unused("categories"),
      ...csv("categories"),
    ],
  },
  {
    name: "Sub-categories",
    tasks: [
      api("sub-categories", "List, with IDs", `GET ${L}/categories/{id}/sub-categories`, [IN_FOOD], { find: `${L}/categories` }),
      api("create a sub-category", "Create", `POST ${L}/categories/{id}/sub-categories`, [IN_FOOD, { ...NAME, value: "Market" }], { find: `${L}/categories` }),
      api("rename a sub-category", "Rename", `PATCH ${L}/categories/{id}/sub-categories/{sub_id}`, [IN_FOOD, BREAD, { ...NAME, label: "New name", value: "Bread and rolls" }], { find: `${L}/categories` }),
      api("delete a sub-category", "Delete", `DELETE ${L}/categories/{id}/sub-categories/{sub_id}`, [IN_FOOD, BREAD], { find: `${L}/categories` }),
    ],
    more: [],
  },
  {
    name: "Transactions",
    tasks: [
      own("transactions", "List or search", [
        { name: "search", label: "Containing", example: "bakery" },
        { name: "account", label: "Account (exact name)", example: "Joint Checking" },
        ...PERIOD,
        { name: "limit", label: "How many at most", type: "number", example: "20" },
      ]),
      api("find transaction", "Find the ID", `GET ${L}/transactions`),
      api("show transaction", "Show one", `GET ${L}/transactions/{id}`, [{ name: "id", label: "Transaction ID", required: true, value: practiceId("a", 4) }], { find: `${L}/transactions` }),
      own("add", "Create", [
        { name: "account", label: "Account", required: true, value: "Joint Checking" },
        { name: "payee", label: "Payee", required: true, value: "Corner Bakery" },
        { name: "category", label: "Category", required: true, value: "Food" },
        { name: "amount", label: "Amount (minus is money out)", required: true, value: "-4.50" },
        DATE,
        { name: "note", label: "Note", example: "Two croissants" },
      ]),
      own("edit transaction", "Change", [
        { name: "id", label: "ID (from the transactions list)", argument: true, required: true, value: "a78dde6c" },
        { name: "amount", label: "New amount (minus is money out)", value: "-5.20" },
        { name: "account", label: "New account" },
        { name: "payee", label: "New payee" },
        { name: "category", label: "New category" },
        { name: "date", label: "New date", type: "date" },
        { name: "note", label: "New note" },
      ]),
      own("delete transaction", "Delete", [
        { name: "id", label: "ID (from the transactions list)", argument: true, required: true, value: "adaa66d1" },
        { name: "series", label: "And the schedule it came from", tick: true },
      ]),
    ],
    more: [
      api("transfer", "Move money between accounts", `POST ${L}/transactions/transfer`, [
        { name: "from_account", label: "From account", required: true, value: "Joint Checking" },
        { name: "to_account", label: "To account", required: true, value: "Rainy Day" },
        { name: "amount", label: "Amount", required: true, number: true, value: "200" },
        { ...DATE, label: "Date", required: true },
      ]),
      api("link transfers", "Find and link transfers", `POST ${L}/transactions/detect-transfers`, [TRY_FIRST]),
      api("fill in categories", "Fill in missing categories", `POST ${L}/transactions/categorize-missing`, [TRY_FIRST]),
      api("remove duplicates", "Remove duplicate scheduled entries", `POST ${L}/transactions/cleanup-duplicates`, [TRY_FIRST], { confirm: true }),
      api("change history", "See what bulk changes did", `GET ${L}/history`),
      api("read a phrase", "See how the search box reads a phrase", `GET ${L}/search/interpret`, [{ name: "q", label: "Phrase", required: true, value: "food over 20 last month" }]),
      api("export transactions", "Save as CSV", `GET ${L}/transactions/export`, [...PERIOD, DELIMITER], { save: "my-transactions.csv" }),
      api("import transactions", "Add from a CSV file", `POST ${L}/transactions/import`, [file("transactions.csv"), DELIMITER, TRY_FIRST]),
    ],
  },
  {
    name: "Scheduled transactions",
    tasks: [
      own("scheduled", "List with next dates"),
      api("find schedule", "Find the ID", `GET ${L}/scheduled-transactions`),
      api("show schedule", "Show one", `GET ${L}/scheduled-transactions/{id}`, [id("schedules", "Harbour Rentals")], { find: `${L}/scheduled-transactions` }),
      api("schedule", "Create", `POST ${L}/scheduled-transactions`, [
        { ...DATE, label: "First date", required: true },
        FREQUENCY,
        AMOUNT,
        { name: "account", label: "Account", required: true, value: "Joint Checking" },
        { name: "vendor", label: "Payee", required: true, value: "Harbour Rentals" },
        { name: "category", label: "Category", required: true, value: "Housing" },
        { name: "end_date", label: "Last date (empty is no end)", type: "date" },
      ]),
      api("change a schedule", "Change", `PATCH ${L}/scheduled-transactions/{id}`, [id("schedules", "Harbour Rentals"), { ...AMOUNT, label: "New amount (minus is money out)", value: "-995" }], { find: `${L}/scheduled-transactions` }),
      own("skip", "Skip a date", [
        { name: "id", label: "Payee or ID", argument: true, required: true, value: "Riverside Gym" },
        { ...DATE, label: "Date to skip (empty is the next one)" },
      ]),
      own("delete scheduled", "Delete", [{ name: "id", label: "Payee or ID", argument: true, required: true, value: "Riverside Gym" }]),
    ],
    more: [
      api("answer missed payments", "Answer missed payments", `POST ${L}/scheduled-transactions/{id}/missed`, [
        id("schedules", "Riverside Gym"),
        { name: "action", label: "Add them or skip them (add, skip)", required: true, value: "add" },
        { ...DATE, label: "Only this date (empty is all of them)" },
      ], { find: `${L}/scheduled-transactions` }),
      api("suggest schedules", "Find payments that repeat", `GET ${L}/scheduled-transactions/suggestions`),
    ],
  },
  {
    name: "Budgets and savings goals",
    tasks: [
      own("budgets", "List with spending"),
      api("find budget", "Find the ID", `GET ${L}/budgets`),
      api("show budget", "Show one", `GET ${L}/budgets/{id}`, [id("budgets", "Food")], { find: `${L}/budgets` }),
      api("create a budget", "Create a budget", `POST ${L}/budgets`, [
        { name: "category", label: "Category (must exist)", required: true, value: "Transport" },
        { name: "target_amount", label: "Target", required: true, number: true, value: "80" },
        { ...FREQUENCY, required: false, value: "" },
      ]),
      api("create a savings goal", "Create a savings goal", `POST ${L}/budgets`, [
        { name: "scope_name", label: "Account you save in", required: true, value: "Rainy Day" },
        { name: "target_amount", label: "Goal", required: true, number: true, value: "9000" },
        { name: "target_date", label: "Reach it by", type: "date" },
      ], { always: { budget_scope: "account", is_goal: true } }),
      own("edit budget", "Change", [
        { name: "id", label: "Budget (name or ID)", argument: true, required: true, value: "Food" },
        { name: "amount", label: "New target", required: true, value: "450" },
      ]),
      own("delete budget", "Delete", [{ name: "id", label: "Budget (name or ID)", argument: true, required: true, value: "Fun" }]),
    ],
    more: [
      api("budget history", "See how past months went", `GET ${L}/budgets/history`),
      api("suggest budgets", "Suggest budgets from past spending", `GET ${L}/budgets/suggestions`),
    ],
  },
  {
    name: "Bills and bank statements",
    tasks: [
      api("get a bill", "Save an attached bill", `GET ${L}/transactions/{id}/attachment`, [{ name: "id", label: "Transaction ID", required: true, value: practiceId("a", 5) }], { find: `${L}/transactions`, save: "my-bill.pdf" }),
      api("attach a bill", "Attach a bill", `PUT ${L}/transactions/{id}/attachment`, [{ name: "id", label: "Transaction ID", required: true, value: practiceId("a", 4) }, file("bill.pdf")], { find: `${L}/transactions` }),
      api("remove a bill", "Remove a bill", `DELETE ${L}/transactions/{id}/attachment`, [{ name: "id", label: "Transaction ID", required: true, value: practiceId("a", 5) }], { find: `${L}/transactions`, always: { confirm_delete: true } }),
    ],
    more: [
      api("read a bill", "Read the date and amount from a bill", `POST ${L}/bills/read`, [file("bill.pdf")], { realOnly: true }),
      api("import a statement", "Import a bank statement (PDF)", `POST ${L}/statements/import`, [file("statement.pdf"), { name: "account", label: "Into account", required: true, value: "Joint Checking" }, TRY_FIRST], { realOnly: true }),
    ],
  },
  {
    name: "Reports and insights",
    tasks: [
      api("list reports", "List", "GET /reports"),
      report("income-expense", "Income and expenses", PERIOD),
      report("net-worth", "Net worth", [{ name: "to", label: "On this day (empty is today)", type: "date" }]),
      report("trends", "Month by month", PERIOD),
      api("analytics", "Spending by category, payee and month", `GET ${L}/analytics`, [
        { name: "group_by", label: "Over time, per", value: "month", choices: [["month", "Month"], ["week", "Week"], ["day", "Day"]] },
        ...PERIOD,
        FORMAT,
      ]),
      api("insights", "What stands out in your spending", `GET ${L}/insights`),
    ],
    more: [],
  },
  {
    name: "Currencies",
    tasks: [
      api("currencies", "List with rates", "GET /currencies"),
      api("show currency", "Show one", "GET /currencies/{code}", [{ name: "code", label: "Code", required: true, value: "EUR" }]),
      api("add a currency", "Create", "POST /currencies", [
        { name: "code", label: "Code", required: true, value: "ISK" },
        { ...NAME, value: "Icelandic Krona" },
        { name: "symbol", label: "Symbol", required: true, value: "kr" },
        { name: "rate", label: "For 1 US dollar", required: true, number: true, value: "138" },
      ]),
      api("change a rate", "Change the rate", "PATCH /currencies/{code}", [{ name: "code", label: "Code", required: true, value: "EUR" }, { name: "rate", label: "For 1 US dollar", required: true, number: true, value: "0.92" }]),
      api("delete a currency", "Delete", "DELETE /currencies/{code}", [{ name: "code", label: "Code", required: true, value: "GBP" }]),
    ],
    more: [
      api("change the default currency", "Choose the default", "PATCH /settings", [{ name: "base_currency", label: "Currency code", required: true, value: "EUR" }]),
      api("refresh rates", "Get the latest rates (goes online)", "POST /currencies/refresh-rates", [], { realOnly: true }),
    ],
  },
  {
    name: "Settings and languages",
    tasks: [
      api("settings", "Show the settings", "GET /settings"),
      api("languages", "List languages", "GET /languages"),
      api("change the language", "Change the language", "PATCH /settings", [{ name: "language", label: "Language code", required: true, value: "nl" }]),
    ],
    more: [],
  },
  {
    name: "AI providers",
    tasks: [
      api("providers", "List, with IDs", "GET /ai-providers"),
      api("show provider", "Show one", "GET /ai-providers/{id}", [id("providers", "Practice helper")], { find: "/ai-providers" }),
      api("add a provider", "Create", "POST /ai-providers", [
        { ...NAME, value: "My provider" },
        { name: "type", label: "Type", choices: ["OPENAI", "GEMINI", "ANTHROPIC", "MISTRAL", "PERPLEXITY", "CUSTOM"].map((type) => [type, type]), value: "CUSTOM" },
        { name: "baseUrl", label: "Address", required: true, value: "http://localhost:11434/v1" },
        { name: "model", label: "Model", example: "its exact name" },
      ]),
      api("change a provider", "Change", "PATCH /ai-providers/{id}", [id("providers", "Practice helper"), { ...NAME, label: "New name", value: "Home helper" }], { find: "/ai-providers" }),
      api("delete a provider", "Delete", "DELETE /ai-providers/{id}", [id("providers", "Practice helper")], { find: "/ai-providers" }),
    ],
    more: [
      api("choose a provider", "Choose the default", "PUT /ai-providers/{id}/default", [id("providers", "Practice helper")], { find: "/ai-providers" }),
    ],
  },
  {
    name: "Backups",
    tasks: [
      api("back up", "Create a backup file", "GET /backups/export", [], { save: "my-backup.json", note: "This file is not encrypted, so keep it somewhere safe." }),
      api("restore a backup", "Restore a backup file", "POST /backups/import", [file("vaulted-backup.json")], { always: { confirm_replace: true }, warning: "This replaces all your books at once, without asking. The app keeps a safety copy of what you had." }),
    ],
    more: [],
  },
  {
    name: "Safety copies",
    tasks: [
      api("safety copies", "List, with IDs", "GET /backups/safety"),
      api("restore a safety copy", "Restore", "POST /backups/safety/{id}/restore", [id("safetyCopies", "Before an import", "Safety copy ID")], { find: "/backups/safety", always: { confirm_restore: true }, warning: "This replaces all your books at once, without asking." }),
      api("delete a safety copy", "Delete", "DELETE /backups/safety/{id}", [id("safetyCopies", "Before an import", "Safety copy ID")], { find: "/backups/safety", always: { confirm_delete: true } }),
    ],
    more: [],
  },
  {
    name: "Scheduled backups",
    tasks: [
      api("scheduled backups", "List, with IDs", "GET /backups/schedules"),
      api("pause a scheduled backup", "Pause", "PATCH /backups/schedules/{id}", [id("backupSchedules", "Every day", "Backup ID")], { find: "/backups/schedules", always: { is_active: false } }),
      api("delete a scheduled backup", "Delete", "DELETE /backups/schedules/{id}", [id("backupSchedules", "Every day", "Backup ID")], { find: "/backups/schedules" }),
    ],
    more: [],
  },
  {
    name: "The connection",
    tasks: [
      api("health", "Check that the app answers", "GET /health"),
      api("everything", "List every request the app knows", "GET /"),
    ],
    more: [],
  },
];

export const ALL_TASKS = GROUPS.flatMap(({ tasks, more }) => [...tasks, ...more]);

/** `vaulted api ...`. What must still be filled in shows as a word in capitals. */
function buildApiCommand(task, values, shell) {
  const given = ({ name, required }) => String(values[name] ?? "").trim() || (required ? name.toUpperCase() : "");
  const typed = (field) => {
    if (field.tick) return values[field.name] ? true : undefined;
    const value = given(field);
    if (!value) return undefined;
    if (field.list) return [value];
    return field.number && Number.isFinite(Number(value)) ? Number(value) : value;
  };
  let path = task.path;
  const rest = [];
  for (const field of task.fields) {
    if (field.name === "file") continue;
    if (path.includes(`{${field.name}}`)) path = path.replace(`{${field.name}}`, encodeURIComponent(given(field)));
    else rest.push([field.name, typed(field)]);
  }
  const filled = Object.fromEntries(rest.filter(([, value]) => value !== undefined));
  let body = {};
  if (task.method === "GET") {
    const query = new URLSearchParams(filled).toString();
    if (query) path += `?${query}`;
  } else {
    body = { ...(task.shape?.(filled) ?? filled), ...task.always, ...(task.confirm && !filled.dry_run && { confirm_delete: true }) };
  }
  const words = ["vaulted api", task.method, quoteFor(path, shell)];
  if (Object.keys(body).length) words.push(quoteFor(JSON.stringify(body), shell));
  const upload = task.fields.find((field) => field.name === "file");
  if (upload) words.push(`--file ${quoteFor(given(upload), shell)}`);
  if (task.save && !values.format) words.push(`--out ${task.save}`);
  if (path.startsWith(L) && String(values.ledger ?? "").trim()) words.push(`--ledger ${quoteFor(String(values.ledger).trim(), shell)}`);
  return words.join(" ");
}

/** Quotes one value for the shell it will be pasted into. */
export function quoteFor(value, shell) {
  if (/^[\w.:/-]+$/.test(value)) return value;
  if (!/["$`\\!“”„]/.test(value)) return `"${value}"`;
  return shell === "powershell" ? `'${value.replace(/['‘’‚‛]/g, "$&$&")}'` : `'${value.replaceAll("'", "'\\''")}'`;
}

/** Turns the builder's choices into a command line. Empty values are left out. */
export function buildCommand(command, values, { shell = "posix", json = false } = {}) {
  const task = ALL_TASKS.find((one) => one.command === command);
  if (task?.method) return buildApiCommand(task, values, shell);
  const parts = ["vaulted", task?.run ?? command];
  for (const [name, raw] of Object.entries(values)) {
    if (raw === true) parts.push(`--${name}`);
    const value = typeof raw === "boolean" ? "" : String(raw ?? "").trim();
    if (!value) continue;
    if (task?.fields.find((field) => field.name === name)?.argument) {
      parts.push(quoteFor(value, shell));
      continue;
    }
    // A value that starts with a dash would be read as an option unless "=" ties it to its own.
    const tie = value.startsWith("-") && name !== "amount" ? "=" : " ";
    parts.push(`--${name}${tie}${quoteFor(value, shell)}`);
  }
  if (json) parts.push("--json");
  return parts.join(" ");
}
