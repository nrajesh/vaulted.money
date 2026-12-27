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

/** What the builder can put together. `field: null` tasks take no options. */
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
  { command: "accounts", label: "See account balances", fields: [] },
  { command: "budgets", label: "Check budgets", fields: [] },
  { command: "ledgers", label: "List ledgers", fields: [] },
];

/** Quotes one value for the shell it will be pasted into. */
export function quoteFor(value, shell) {
  if (/^[\w.:/-]+$/.test(value)) return value;
  if (!/["$`\\!“”„]/.test(value)) return `"${value}"`;
  return shell === "powershell" ? `'${value.replace(/['‘’‚‛]/g, "$&$&")}'` : `'${value.replaceAll("'", "'\\''")}'`;
}

/** Turns the builder's choices into a command line. Empty values are left out. */
export function buildCommand(command, values, { shell = "posix", json = false } = {}) {
  const parts = ["vaulted", command];
  for (const [name, raw] of Object.entries(values)) {
    const value = String(raw ?? "").trim();
    if (!value) continue;
    // A value that starts with a dash would be read as an option unless "=" ties it to its own.
    const tie = value.startsWith("-") && name !== "amount" ? "=" : " ";
    parts.push(`--${name}${tie}${quoteFor(value, shell)}`);
  }
  if (json) parts.push("--json");
  return parts.join(" ");
}
