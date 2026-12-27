/** Reading and writing command lines: shared by the practice terminal, the builder and their tests. */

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

/** What the builder can put together. An `argument` field goes right after the command, without an option name. */
export const TASKS = [
  {
    command: "transactions",
    label: "Find transactions",
    fields: [
      { name: "search", label: "Containing", example: "bakery" },
      { name: "account", label: "Account (exact name)", example: "Joint Checking" },
      { name: "from", label: "From", type: "date" },
      { name: "to", label: "To", type: "date" },
      { name: "limit", label: "How many at most", type: "number", example: "20" },
    ],
  },
  {
    command: "add",
    label: "Add a transaction",
    fields: [
      { name: "account", label: "Account", required: true, value: "Joint Checking" },
      { name: "payee", label: "Payee", required: true, value: "Corner Bakery" },
      { name: "category", label: "Category", required: true, value: "Food" },
      { name: "amount", label: "Amount (minus is money out)", required: true, value: "-4.50" },
      { name: "date", label: "Date (empty is today)", type: "date" },
      { name: "note", label: "Note", example: "Two croissants" },
    ],
  },
  {
    command: "edit transaction",
    label: "Change a transaction",
    fields: [
      { name: "id", label: "ID (from the transactions list)", argument: true, required: true, value: "a78dde6c" },
      { name: "amount", label: "New amount (minus is money out)", example: "-5.20" },
      { name: "account", label: "New account" },
      { name: "payee", label: "New payee" },
      { name: "category", label: "New category" },
      { name: "date", label: "New date", type: "date" },
      { name: "note", label: "New note" },
    ],
  },
  {
    command: "edit budget",
    label: "Change a budget",
    fields: [
      { name: "id", label: "Budget (name or ID)", argument: true, required: true, value: "Food" },
      { name: "amount", label: "New target", required: true, value: "450" },
    ],
  },
  {
    command: "delete transaction",
    label: "Delete a transaction",
    fields: [{ name: "id", label: "ID (from the transactions list)", argument: true, required: true, value: "adaa66d1" }],
  },
  {
    command: "delete budget",
    label: "Delete a budget",
    fields: [{ name: "id", label: "Budget (name or ID)", argument: true, required: true, value: "Fun" }],
  },
  { command: "accounts", label: "See account balances", fields: [] },
  { command: "budgets", label: "Check budgets", fields: [] },
  { command: "ledgers", label: "List ledgers", fields: [] },
];

const NUMBER = "-?[0-9]+([.][0-9]+)?";
const named = (kind, what, example) => [
  { command: `rename ${what}`, label: `Rename ${what}`, method: "PATCH", kind, one: true, body: [{ name: "name", label: "New name", required: true, example }] },
  { command: `delete ${what}`, label: `Delete ${what}`, method: "DELETE", kind, one: true },
];

const LEDGER_ID = { name: "ledger_id", label: "Ledger ID", required: true };
const ID = { name: "id", label: "Its ID", required: true };
const AMOUNT = { name: "amount", label: "Amount (minus is money out)", required: true, number: true, pattern: NUMBER, example: "-45" };
const PERIOD = [
  { name: "from", label: "From", type: "date" },
  { name: "to", label: "To", type: "date" },
];
const FORMAT = { name: "format", label: "Format (empty is JSON)", example: "csv", pattern: "csv|json" };
const report = (type, label, query) => ({ command: `report ${type}`, label, method: "GET", kind: "reports", after: type, query: [...query, FORMAT] });

/**
 * What has no command of its own and goes through `vaulted api`.
 * The address is /ledgers/LEDGER_ID/<kind>, then the item's ID when `one` is
 * set, then `after`; tasks with a `path` use that instead. `body` fields become
 * the JSON at the end, `query` fields the part after "?".
 */
export const API_TASKS = [
  ...named("accounts", "an account", "Main Account"),
  ...named("vendors", "a payee", "Corner Bakery"),
  ...named("categories", "a category", "Groceries"),
  { command: "list scheduled transactions", label: "List scheduled transactions", method: "GET", kind: "scheduled-transactions" },
  {
    command: "schedule a transaction",
    label: "Schedule a transaction",
    method: "POST",
    kind: "scheduled-transactions",
    body: [
      { name: "date", label: "First date", type: "date", required: true },
      { name: "frequency", label: "How often", required: true, value: "Monthly", example: "Weekly, Monthly or 2w", pattern: "Daily|Weekly|Monthly|Yearly|One-time|[1-9][0-9]*[dwmy]" },
      AMOUNT,
      { name: "account", label: "Account", required: true, example: "Joint Checking" },
      { name: "vendor", label: "Payee", required: true, example: "Harbour Rentals" },
      { name: "category", label: "Category", required: true, example: "Housing" },
      { name: "end_date", label: "Last date (empty is no end)", type: "date" },
    ],
  },
  { command: "change a scheduled transaction", label: "Change a scheduled transaction", method: "PATCH", kind: "scheduled-transactions", one: true, body: [{ ...AMOUNT, label: "New amount (minus is money out)" }] },
  { command: "skip a scheduled date", label: "Skip one scheduled date", method: "POST", kind: "scheduled-transactions", one: true, after: "skip", body: [{ name: "date", label: "Date to skip", type: "date", required: true }] },
  { command: "delete a scheduled transaction", label: "Delete a scheduled transaction", method: "DELETE", kind: "scheduled-transactions", one: true },
  {
    command: "create a budget",
    label: "Create a monthly budget",
    method: "POST",
    kind: "budgets",
    body: [
      { name: "category", label: "Category (must exist)", required: true, example: "Food" },
      { name: "target_amount", label: "Target", required: true, number: true, pattern: NUMBER, example: "400" },
    ],
  },
  report("income-expense", "Report: income and expenses", PERIOD),
  report("net-worth", "Report: net worth", [{ name: "to", label: "On this day (empty is today)", type: "date" }]),
  report("trends", "Report: month by month", PERIOD),
  { command: "see the settings", label: "See the app's settings", method: "GET", path: "/settings" },
  { command: "change the default currency", label: "Change the default currency", method: "PATCH", path: "/settings", body: [{ name: "base_currency", label: "Currency code", required: true, example: "EUR" }] },
  { command: "change the language", label: "Change the app's language", method: "PATCH", path: "/settings", body: [{ name: "language", label: "Language code", required: true, example: "nl" }] },
].map((task) => ({
  body: [],
  query: [],
  ...task,
  fields: [...(task.path ? [] : [LEDGER_ID]), ...(task.one ? [ID] : []), ...(task.body ?? []), ...(task.query ?? [])],
}));

/** `vaulted api ...` for one of the tasks above. What must still be filled in shows as a word in capitals. */
function buildApiCommand(task, values, shell) {
  const given = ({ name, required }) => String(values[name] ?? "").trim() || (required ? name.toUpperCase() : "");
  const parts = [task.kind, task.one && given(ID), task.after].filter(Boolean);
  const path = task.path ?? ["/ledgers", given(LEDGER_ID), ...parts].join("/");
  const query = new URLSearchParams(task.query.map((field) => [field.name, given(field)]).filter(([, value]) => value)).toString();
  const words = ["vaulted api", task.method, quoteFor(query ? `${path}?${query}` : path, shell)];
  if (task.body.length) {
    const body = task.body.filter(given).map((field) => {
      const value = given(field);
      return [field.name, field.number && Number.isFinite(Number(value)) ? Number(value) : value];
    });
    words.push(quoteFor(JSON.stringify(Object.fromEntries(body)), shell));
  }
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
  const apiTask = API_TASKS.find((task) => task.command === command);
  if (apiTask) return buildApiCommand(apiTask, values, shell);
  const parts = ["vaulted", command];
  const isArgument = (name) => TASKS.find((task) => task.command === command)?.fields.find((field) => field.name === name)?.argument;
  for (const [name, raw] of Object.entries(values)) {
    const value = String(raw ?? "").trim();
    if (!value) continue;
    if (isArgument(name)) {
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
