#!/usr/bin/env node
/**
 * `vaulted`: Vaulted Money from the command line, over the desktop app's Local
 * API. The app must be running with the Local API switched on. No
 * dependencies (Node 18+), and the same behaviour on macOS, Windows and Linux:
 * plain text, dates as YYYY-MM-DD, amounts with a dot.
 */
import { realpathSync } from "node:fs";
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
  api METHOD PATH [JSON]       any other Local API request

  --ledger NAME                needed when you have more than one ledger
  --json                       print the raw answer, for scripts`;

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
  help: { type: "boolean", short: "h" },
};

const pad = (n) => String(n).padStart(2, "0");
const day = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const money = (n) => (typeof n === "number" ? n.toFixed(2) : "");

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

export async function run(argv, { fetchImpl = fetch, env = process.env, now = new Date(), out = console.log, err = console.error } = {}) {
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
        show(json, [
          ["Date", "Account", "Payee", "Category", "Amount", "Currency"],
          ...json.data.map((tx) => [String(tx.date).slice(0, 10), tx.account, tx.vendor, tx.category, money(tx.amount), tx.currency]),
        ]);
        return 0;
      }
      case "add": {
        const missing = ["account", "payee", "category", "amount"].filter((name) => !values[name]);
        if (missing.length) throw new Error(`Missing ${missing.map((name) => `--${name}`).join(", ")}`);
        const amount = Number(values.amount);
        if (!Number.isFinite(amount)) throw new Error(`--amount must be a number like -12.50, got "${values.amount}".`);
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
        out(values.json ? JSON.stringify(json, null, 2) : `Added ${money(amount)} to ${values.account}.`);
        return 0;
      }
      case "budgets": {
        const { id } = await ledger();
        const { json } = await api("GET", `/ledgers/${id}/budgets`);
        show(json, [["Budget", "Spent", "Target", "Currency"], ...json.data.map((b) => [b.category_name, money(b.spent_amount), money(b.target_amount), b.currency])]);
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
