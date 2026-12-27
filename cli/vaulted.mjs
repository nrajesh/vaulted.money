#!/usr/bin/env node
/**
 * `vaulted`: Vaulted Money from the command line, over the desktop app's Local
 * API. The app must be running with the Local API switched on. No
 * dependencies (Node 18+), and the same behaviour on macOS, Windows and Linux:
 * plain text, dates as YYYY-MM-DD, amounts with a dot.
 */
import { realpathSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { loadConnection } from "../mcp/server.mjs";

const USAGE = `Usage: node vaulted.mjs <command> [options]

  ledgers                      list your ledgers
  accounts                     accounts and their balances
  transactions                 newest first; --search TEXT --from DATE --to DATE
                               --account NAME --limit N (default 20)
  add                          --account NAME --payee NAME --category NAME
                               --amount N (negative is money out) [--date DATE]
                               [--note TEXT]
  budgets                      budgets and savings goals
  edit transaction ID          any of --account NAME --payee NAME --category NAME
                               --amount N --date DATE --note TEXT
  edit budget NAME             --amount N (the new target)
  delete transaction ID        shows it and asks first; --yes skips the question
  delete budget NAME           the same, for a budget or savings goal
  api METHOD PATH [JSON]       any other Local API request

  --ledger NAME                needed when you have more than one ledger
  --json                       print the raw answer, for scripts

"transactions" and "budgets" show the ID of each row. Use it for a budget too
when two share a name.`;

const OPTIONS = {
  ledger: { type: "string" },
  search: { type: "string" },
  from: { type: "string" },
  to: { type: "string" },
  account: { type: "string" },
  limit: { type: "string" },
  payee: { type: "string" },
  category: { type: "string" },
  amount: { type: "string" },
  date: { type: "string" },
  note: { type: "string" },
  json: { type: "boolean" },
  yes: { type: "boolean", short: "y" },
  help: { type: "boolean", short: "h" },
};

const pad = (n) => String(n).padStart(2, "0");
const day = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const money = (n) => (typeof n === "number" ? n.toFixed(2) : "");

/** The API's name for each option that "edit transaction" can change. */
const TRANSACTION_FIELDS = { account: "account", payee: "vendor", category: "category", amount: "amount", date: "date", note: "remarks" };

/** Fewer characters than this are too easy to match by accident. */
const SHORTEST_ID = 4;

/** The start of each ID, as short as tells these rows apart (8 characters or more). */
const shortIds = (rows) => {
  const ids = rows.map((row) => String(row.id));
  const longest = Math.max(8, ...ids.map((id) => id.length));
  let length = 8;
  while (length < longest && new Set(ids.map((id) => id.slice(0, length))).size < ids.length) length++;
  return ids.map((id) => id.slice(0, length));
};

const parseAmount = (text) => {
  const amount = Number(text);
  if (!text.trim() || !Number.isFinite(amount)) throw new Error(`--amount must be a number like -12.50, got "${text}".`);
  return amount;
};

/** Asks in the terminal. A script has nobody to ask, so there it refuses. */
const askInTerminal = async (question) => {
  if (!process.stdin.isTTY) throw new Error("Nothing was deleted. Add --yes to delete without being asked.");
  const terminal = createInterface({ input: process.stdin, output: process.stderr });
  // Ctrl+C or Ctrl+D at the question means no.
  const closed = new Promise((resolve) => terminal.once("close", () => resolve("")));
  try {
    const answer = await Promise.race([terminal.question(`${question} [y/N] `).catch(() => ""), closed]);
    return /^y(es)?$/i.test(answer.trim());
  } finally {
    terminal.close();
  }
};

/** Columns as wide as their longest cell; numbers line up on the right. */
const table = (rows) => {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => String(row[i] ?? "").length)));
  return rows
    .map((row) =>
      row
        .map((cell, i) => {
          const value = String(cell ?? "");
          return /^-?\d+\.\d\d$/.test(value) ? value.padStart(widths[i]) : value.padEnd(widths[i]);
        })
        .join("  ")
        .trimEnd(),
    )
    .join("\n");
};

export async function run(argv, { fetchImpl = fetch, env = process.env, now = new Date(), out = console.log, err = console.error, ask = askInTerminal } = {}) {
  try {
    // "--amount -5" would read -5 as an option: join the two.
    const args = [];
    for (let i = 0; i < argv.length; i++) {
      if (argv[i] === "--amount" && argv[i + 1] !== undefined) args.push(`--amount=${argv[++i]}`);
      else args.push(argv[i]);
    }
    const { values, positionals } = parseArgs({ args, options: OPTIONS, allowPositionals: true });
    const [command, ...rest] = positionals;
    if (values.help || command === "help") {
      out(USAGE);
      return 0;
    }

    const api = async (method, path, { query = {}, body } = {}) => {
      const { baseUrl, token } = loadConnection(env);
      const url = new URL(baseUrl.replace(/\/$/, "") + path);
      for (const [key, value] of Object.entries(query)) if (value !== undefined) url.searchParams.set(key, String(value));
      let reply;
      try {
        reply = await fetchImpl(url, {
          method,
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch {
        throw new Error("Vaulted Money is not running. Open the desktop app and try again.");
      }
      const raw = await reply.text();
      let json;
      try {
        json = raw ? JSON.parse(raw) : null;
      } catch {
        json = undefined;
      }
      if (!reply.ok) throw new Error(json?.error?.message ?? `The app answered ${reply.status}.`);
      return { json, raw };
    };

    /** The ledger named with --ledger, or the only one there is. */
    const ledger = async () => {
      const all = (await api("GET", "/ledgers")).json.data;
      const names = all.map((l) => l.name).sort().join(", ");
      if (values.ledger) {
        const found = all.find((l) => l.name.toLowerCase() === values.ledger.trim().toLowerCase());
        if (!found) throw new Error(`No ledger called "${values.ledger}". You have: ${names}`);
        return found;
      }
      if (all.length === 1) return all[0];
      throw new Error(all.length ? `Say which ledger with --ledger: ${names}` : "There are no ledgers yet.");
    };

    const show = (reply, rows) => out(values.json ? JSON.stringify(reply, null, 2) : rows.length > 1 ? table(rows) : "Nothing to show.");

    const transactionRow = (tx) => [String(tx.date).slice(0, 10), tx.account, tx.vendor, tx.category, money(tx.amount), tx.currency];
    const TRANSACTION_COLUMNS = ["Date", "Account", "Payee", "Category", "Amount", "Currency"];
    const budgetRow = (b) => [b.category_name, money(b.spent_amount), money(b.target_amount), b.currency];
    const BUDGET_COLUMNS = ["Budget", "Spent", "Target", "Currency"];

    /** Everything a list has, however many pages it takes. */
    const readAll = async (path) => {
      const rows = [];
      for (;;) {
        const { json } = await api("GET", path, { query: { limit: 1000, offset: rows.length } });
        rows.push(...json.data);
        if (!json.data.length || rows.length >= (json.total ?? 0)) return rows;
      }
    };

    /** The one transaction or budget that "edit" and "delete" are about. Never guesses between two. */
    const target = async () => {
      const kind = { transaction: "transaction", transactions: "transaction", budget: "budget", budgets: "budget" }[rest[0]];
      const wanted = rest[1]?.trim();
      if (!kind || !wanted) throw new Error(`Use: ${command} transaction ID, or ${command} budget NAME`);
      if (rest.length > 2) throw new Error(`One at a time. Put a name with spaces in quotes: ${command} ${kind} "${rest.slice(1).join(" ")}"`);

      const { id: ledgerId } = await ledger();
      const list = `/ledgers/${ledgerId}/${kind}s`;
      const rows = await readAll(list);
      const text = wanted.toLowerCase();
      let found = rows.filter((row) => row.id.toLowerCase() === text);
      if (!found.length && kind === "budget") found = rows.filter((row) => (row.category_name ?? "").trim().toLowerCase() === text);
      if (!found.length && text.length >= SHORTEST_ID) found = rows.filter((row) => row.id.toLowerCase().startsWith(text));
      if (!found.length) {
        throw new Error(`No ${kind} "${wanted}". "vaulted ${kind}s" shows the ${kind === "budget" ? "names and IDs" : "IDs"}.`);
      }
      if (found.length > 1) {
        const ids = shortIds(found);
        const [columns, row] = kind === "budget" ? [BUDGET_COLUMNS, budgetRow] : [TRANSACTION_COLUMNS, transactionRow];
        const shown = found.slice(0, 10).map((item, i) => [ids[i], ...row(item)]);
        throw new Error(`"${wanted}" fits ${found.length} ${kind}s. Use the ID of the one you mean:\n${table([["ID", ...columns], ...shown])}`);
      }
      return { kind, ledgerId, item: found[0], path: `${list}/${encodeURIComponent(found[0].id)}` };
    };

    switch (command) {
      case "ledgers": {
        const { json } = await api("GET", "/ledgers");
        show(json, [["Ledger", "Currency"], ...json.data.map((l) => [l.name, l.currency])]);
        return 0;
      }
      case "accounts": {
        const { id } = await ledger();
        const { json } = await api("GET", `/ledgers/${id}/accounts`);
        show(json, [["Account", "Type", "Balance", "Currency"], ...json.data.map((a) => [a.name, a.type, money(a.balance), a.currency])]);
        return 0;
      }
      case "transactions": {
        const { id } = await ledger();
        const { json } = await api("GET", `/ledgers/${id}/transactions`, {
          query: { search: values.search, from: values.from, to: values.to, account: values.account, limit: values.limit ?? 20 },
        });
        const ids = shortIds(json.data);
        show(json, [["ID", ...TRANSACTION_COLUMNS], ...json.data.map((tx, i) => [ids[i], ...transactionRow(tx)])]);
        return 0;
      }
      case "add": {
        const missing = ["account", "payee", "category", "amount"].filter((name) => !values[name]);
        if (missing.length) throw new Error(`Missing ${missing.map((name) => `--${name}`).join(", ")}`);
        const amount = parseAmount(values.amount);
        const { id } = await ledger();
        const { json } = await api("POST", `/ledgers/${id}/transactions`, {
          body: {
            date: values.date ?? day(now),
            amount,
            account: values.account,
            vendor: values.payee,
            category: values.category,
            remarks: values.note,
          },
        });
        out(values.json ? JSON.stringify(json, null, 2) : `Added ${money(amount)} to ${values.account}. ID: ${shortIds([json])[0]}`);
        return 0;
      }
      case "budgets": {
        const { id } = await ledger();
        const { json } = await api("GET", `/ledgers/${id}/budgets`);
        const ids = shortIds(json.data);
        show(json, [["ID", ...BUDGET_COLUMNS], ...json.data.map((b, i) => [ids[i], ...budgetRow(b)])]);
        return 0;
      }
      case "edit": {
        const { kind, ledgerId, item, path } = await target();
        const allowed = kind === "budget" ? ["amount"] : Object.keys(TRANSACTION_FIELDS);
        const given = Object.keys(TRANSACTION_FIELDS).filter((name) => values[name] !== undefined);
        const options = allowed.map((name) => `--${name}`).join(", ");
        const wrong = given.filter((name) => !allowed.includes(name));
        if (wrong.length) throw new Error(`A ${kind} has no ${wrong.map((name) => `--${name}`).join(", ")} to change here. You can use: ${options}`);
        if (!given.length) throw new Error(`Say what to change: ${options}`);

        const body = {};
        for (const name of given) body[TRANSACTION_FIELDS[name]] = name === "amount" ? parseAmount(values.amount) : values[name];
        if (kind === "budget") {
          if (body.amount <= 0) throw new Error("A budget's --amount must be more than zero.");
          const { json } = await api("PATCH", path, { body: { target_amount: body.amount } });
          out(values.json ? JSON.stringify(json, null, 2) : table([["", ...BUDGET_COLUMNS], ["Was", ...budgetRow(item)], ["Now", ...budgetRow(json)]]));
          return 0;
        }
        if (body.account && body.account !== item.account) {
          // As in the app, a transaction is in the currency of its account.
          const accounts = (await api("GET", `/ledgers/${ledgerId}/accounts`)).json.data;
          const currency = accounts.find((account) => account.name === body.account)?.currency;
          if (currency) body.currency = currency;
        }
        const { json } = await api("PATCH", path, { body });
        const row = (tx) => [...transactionRow(tx), ...(values.note === undefined ? [] : [tx.remarks])];
        const columns = [...TRANSACTION_COLUMNS, ...(values.note === undefined ? [] : ["Note"])];
        out(values.json ? JSON.stringify(json, null, 2) : table([["", ...columns], ["Was", ...row(item)], ["Now", ...row(json)]]));
        return 0;
      }
      case "delete": {
        const { kind, item, path } = await target();
        // With --json, only the answer goes to standard output.
        const say = values.json ? err : out;
        say(kind === "budget" ? table([BUDGET_COLUMNS, budgetRow(item)]) : table([TRANSACTION_COLUMNS, transactionRow(item)]));
        if (item.transfer_id && !item.transfer_id.startsWith("split-")) say("This is one side of a transfer. The other side goes too.");
        if (item.has_attachment) say("The bill attached to it goes too.");
        if (!values.yes && !(await ask(`Delete this ${kind}?`))) {
          say("Nothing was deleted.");
          return 1;
        }
        await api("DELETE", path);
        out(values.json ? JSON.stringify(item, null, 2) : "Deleted.");
        return 0;
      }
      case "api": {
        const [method, path, body] = rest;
        if (!method || !path?.startsWith("/")) throw new Error("Use: api METHOD /path [JSON]");
        const url = new URL(path, "http://local");
        const reply = await api(method.toUpperCase(), url.pathname, {
          query: Object.fromEntries(url.searchParams),
          body: body === undefined ? undefined : JSON.parse(body),
        });
        out(reply.json === undefined ? reply.raw : JSON.stringify(reply.json, null, 2));
        return 0;
      }
      default:
        throw new Error(command ? `Unknown command "${command}".\n\n${USAGE}` : USAGE);
    }
  } catch (error) {
    err(error.message);
    return 1;
  }
}

// Run when called as a program (also through a link), not when imported.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exitCode = await run(process.argv.slice(2));
}
