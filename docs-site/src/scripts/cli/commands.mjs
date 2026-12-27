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
  { command: `rename ${what}`, label: `Rename ${what}`, method: "PATCH", kind, body: [{ name: "name", label: "New name", required: true, example }] },
  { command: `delete ${what}`, label: `Delete ${what}`, method: "DELETE", kind, body: [] },
];

/**
 * What has no command of its own and goes through `vaulted api`. `kind` is the
 * last part of the API path; `body` fields become the JSON at the end.
 */
export const API_TASKS = [
  ...named("accounts", "an account", "Main Account"),
  ...named("vendors", "a payee", "Corner Bakery"),
  ...named("categories", "a category", "Groceries"),
  {
    command: "change a scheduled transaction",
    label: "Change a scheduled transaction",
    method: "PATCH",
    kind: "scheduled-transactions",
    body: [{ name: "amount", label: "New amount (minus is money out)", required: true, number: true, pattern: NUMBER, example: "-45" }],
  },
  { command: "delete a scheduled transaction", label: "Delete a scheduled transaction", method: "DELETE", kind: "scheduled-transactions", body: [] },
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
].map((task) => ({
  ...task,
  fields: [
    { name: "ledger_id", label: "Ledger ID", required: true },
    ...(task.method === "POST" ? [] : [{ name: "id", label: "Its ID", required: true }]),
    ...task.body,
  ],
}));

/** `vaulted api ...` for one of the tasks above. What is still empty shows as a word in capitals. */
function buildApiCommand(task, values, shell) {
  const given = (name) => String(values[name] ?? "").trim();
  const path = ["/ledgers", given("ledger_id") || "LEDGER_ID", task.kind, ...(task.method === "POST" ? [] : [given("id") || "ID"])].join("/");
  const parts = ["vaulted api", task.method, quoteFor(path, shell)];
  if (task.body.length) {
    const body = task.body.map(({ name, number }) => {
      const value = given(name);
      return [name, number && value && Number.isFinite(Number(value)) ? Number(value) : value || name.toUpperCase()];
    });
    parts.push(quoteFor(JSON.stringify(Object.fromEntries(body)), shell));
  }
  return parts.join(" ");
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
