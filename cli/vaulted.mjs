#!/usr/bin/env node
/**
 * `vaulted`: Vaulted Money from the command line, over the desktop app's Local
 * API. The app must be running with the Local API switched on. No
 * dependencies (Node 18+), and the same behaviour on macOS, Windows and Linux:
 * plain text, dates as YYYY-MM-DD, amounts with a dot.
 */
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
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
  delete transaction ID        shows it and asks first; --yes skips the question,
                               --series also deletes the schedule it came from
  delete budget NAME           the same, for a budget or savings goal
  scheduled                    scheduled transactions and their next dates
  skip PAYEE                   skip the next date of a scheduled transaction, or
                               --date DATE; asks "skip date or delete series?"
  delete scheduled PAYEE       the same question; --yes deletes the series
  api METHOD PATH [JSON]       any other Local API request; ":ledger" in the path
                               becomes your ledger's ID, --file PATH sends a file
                               (a bill, statement, CSV or backup) and --out PATH
                               saves the answer as a new file

  --ledger NAME                needed when you have more than one ledger
  --json                       print the raw answer, for scripts

"transactions", "budgets" and "scheduled" show the ID of each row. Use it instead
of a name when two share one.`;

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
  series: { type: "boolean" },
  file: { type: "string" },
  out: { type: "string" },
  help: { type: "boolean", short: "h" },
};

const pad = (n) => String(n).padStart(2, "0");
const day = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
/** An amount with the decimals of its currency: 2 for euro, 0 for yen, 3 for dinar. */
const money = (n, currency) => {
  let decimals = 2;
  try {
    decimals = new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
  } catch {
    // None given, or one the person made up.
  }
  return typeof n === "number" ? n.toFixed(decimals) : "";
};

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

/** Asks in the terminal and returns what was typed; null when nobody can answer, as in a script. */
const askInTerminal = async (question) => {
  if (!process.stdin.isTTY) return null;
  const terminal = createInterface({ input: process.stdin, output: process.stderr });
  // Ctrl+C or Ctrl+D at the question means no.
  const closed = new Promise((resolve) => terminal.once("close", () => resolve("")));
  try {
    return await Promise.race([terminal.question(`${question} `).catch(() => ""), closed]);
  } finally {
    terminal.close();
  }
};

const UNITS = { d: "day", w: "week", m: "month", y: "year" };
const NAMED = { Daily: "1d", Weekly: "1w", Monthly: "1m", Quarterly: "3m", Yearly: "1y", "One-time": "" };

/** "1m" and "Monthly" as "every month", "2w" as "every 2 weeks", with the day when one is named. */
const repeats = ({ frequency, repeat_on: on }) => {
  const [, count, unit] = /^(\d+)([dwmy])$/.exec(NAMED[frequency] ?? frequency) ?? [];
  if (!unit) return "once";
  const every = count === "1" ? `every ${UNITS[unit]}` : `every ${count} ${UNITS[unit]}s`;
  if (!on) return every;
  return `${every}, ${/^\d/.test(on) ? `day ${on}` : on.replace("-", " ").replace("weekend", "weekend day")}`;
};

/** The JSON after "api METHOD PATH", with a hint for the usual cause of trouble. */
const parseJson = (text = "{}") => {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`The last part must be JSON in single quotes, like '{"name": "Main Account"}'. Received: ${text}`);
  }
};

/** A file as the fields the request it goes to expects. */
const fileFields = (file, path, readFile) => {
  let content;
  try {
    content = readFile(file);
  } catch (error) {
    throw new Error(`Could not read ${file}: ${error.message}`);
  }
  if (/\/(transactions|accounts|vendors|categories)\/import$/.test(path)) return { csv: content.toString("utf8") };
  if (/\/backups\/import$/.test(path)) return /\.zip$/i.test(file) ? { content_base64: content.toString("base64") } : { content: content.toString("utf8") };
  return { file_name: basename(file), content_base64: content.toString("base64") };
};

/** Saves an answer as a new file only its owner can read: it may hold a whole ledger. */
const saveFile = (file, bytes) => writeFileSync(file, bytes, { flag: "wx", mode: 0o600 });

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

export async function run(argv, { fetchImpl = fetch, env = process.env, now = new Date(), out = console.log, err = console.error, ask = askInTerminal, readFile = readFileSync, writeFile = saveFile } = {}) {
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

    const api = async (method, path, { query = {}, body, bytes = false } = {}) => {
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
      if (bytes && reply.ok) return { bytes: new Uint8Array(await reply.arrayBuffer()) };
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

    const transactionRow = (tx) => [String(tx.date).slice(0, 10), tx.account, tx.vendor, tx.category, money(tx.amount, tx.currency), tx.currency];
    const TRANSACTION_COLUMNS = ["Date", "Account", "Payee", "Category", "Amount", "Currency"];
    const scheduledRow = (s) => [s.next_date ?? "ended", repeats(s), s.account, s.vendor, s.category, money(s.amount, s.currency), s.currency];
    const budgetRow = (b) => [b.category_name, money(b.spent_amount, b.currency), money(b.target_amount, b.currency), b.currency];
    const BUDGET_COLUMNS = ["Budget", "Spent", "Target", "Currency"];
    const SCHEDULED_COLUMNS = ["Next", "Repeats", "Account", "Payee", "Category", "Amount", "Currency"];

    /** What "edit", "skip" and "delete" work on. `name` can stand in for the ID. */
    const KINDS = {
      transaction: { path: "transactions", list: "transactions", many: "transactions", row: transactionRow, columns: TRANSACTION_COLUMNS },
      budget: { path: "budgets", list: "budgets", many: "budgets", row: budgetRow, columns: BUDGET_COLUMNS, name: (b) => b.category_name },
      scheduled: { path: "scheduled-transactions", list: "scheduled", many: "scheduled transactions", row: scheduledRow, columns: SCHEDULED_COLUMNS, name: (s) => s.vendor },
    };

    /** Everything a list has, however many pages it takes. */
    const readAll = async (path) => {
      const rows = [];
      for (;;) {
        const { json } = await api("GET", path, { query: { limit: 1000, offset: rows.length } });
        rows.push(...json.data);
        if (!json.data.length || rows.length >= (json.total ?? 0)) return rows;
      }
    };

    /** The one item a command is about. Never guesses between two. */
    const target = async (kind, words) => {
      const { path, list, many, row, columns, name } = KINDS[kind];
      const wanted = words[0].trim();
      if (words.length > 1) throw new Error(`One at a time. Put a name with spaces in quotes: "${words.join(" ")}"`);

      const { id: ledgerId } = await ledger();
      const base = `/ledgers/${ledgerId}/${path}`;
      const rows = await readAll(base);
      const text = wanted.toLowerCase();
      let found = rows.filter((item) => item.id.toLowerCase() === text);
      if (!found.length && name) found = rows.filter((item) => (name(item) ?? "").trim().toLowerCase() === text);
      if (!found.length && text.length >= SHORTEST_ID) found = rows.filter((item) => item.id.toLowerCase().startsWith(text));
      if (!found.length) {
        throw new Error(`No ${kind === "scheduled" ? "scheduled transaction" : kind} "${wanted}". "vaulted ${list}" shows the ${name ? "names and IDs" : "IDs"}.`);
      }
      if (found.length > 1) {
        const ids = shortIds(found);
        const shown = found.slice(0, 10).map((item, i) => [ids[i], ...row(item)]);
        throw new Error(`"${wanted}" fits ${found.length} ${many}. Use the ID of the one you mean:\n${table([["ID", ...columns], ...shown])}`);
      }
      return { ledgerId, item: found[0], path: `${base}/${encodeURIComponent(found[0].id)}` };
    };

    /** "transaction ID" or "budget NAME" after the command, plural or not. */
    const kindGiven = (...kinds) => {
      const kind = kinds.find((name) => rest[0] === name || rest[0] === `${name}s`);
      if (!kind || !rest[1]?.trim()) {
        const hint = { transaction: "ID", budget: "NAME", scheduled: "PAYEE" };
        throw new Error(`Use: ${kinds.map((name) => `${command} ${name} ${hint[name]}`).join(", or ")}`);
      }
      return kind;
    };

    /** With --json, only the answer goes to standard output. */
    const say = values.json ? err : out;
    /** Asks, and stops when there is nobody to answer. */
    const answer = async (question, suggested, otherwise) => {
      const typed = await ask(question, suggested);
      if (typed === null) throw new Error(`Nothing was changed. ${otherwise}`);
      return typed.trim().toLowerCase();
    };
    const confirm = async (question) => values.yes || /^y(es)?$/.test(await answer(`${question} [y/N]`, "y", "Add --yes to delete without being asked."));
    /** The app's two buttons: only this date, or the whole series. Anything else is neither. */
    const chooseSeries = async (key, only, series, otherwise) => {
      const typed = await answer(`  ${key}  ${only}\n  s  ${series}\nType ${key} or s, or press Enter to change nothing:`, key, otherwise);
      return typed === key ? "only" : typed === "s" ? "series" : null;
    };
    const unchanged = () => {
      say("Nothing was changed.");
      return 1;
    };

    /** "skip" and "delete scheduled": one question, but --yes answers it differently. */
    const skipOrDelete = async (words, withYes) => {
      const { item, path } = await target("scheduled", words);
      const date = values.date ?? item.next_date;
      say(table([SCHEDULED_COLUMNS, scheduledRow(item)]));
      if (item.transfer_id) say("This is a transfer. Both of its sides change.");
      const canSkip = Boolean(date) && item.frequency !== "One-time";
      if (!canSkip && withYes === "only") throw new Error("It has no date to skip. To remove it, use: delete scheduled");

      let choice = withYes;
      if (!values.yes) {
        choice = canSkip
          ? await chooseSeries("d", `Skip date: only ${date}`, "Delete series: it never comes back", "Add --yes to skip the date (skip) or delete the series (delete scheduled).")
          : (await confirm("Delete this scheduled transaction?")) && "series";
      }
      if (!choice) return unchanged();
      if (choice === "only") {
        const { json } = await api("POST", `${path}/skip`, { body: { date } });
        out(values.json ? JSON.stringify(json, null, 2) : `Skipped ${date}. ${json.next_date ? `The next date is ${json.next_date}.` : "No dates are left."}`);
        return 0;
      }
      await api("DELETE", path);
      out(values.json ? JSON.stringify(item, null, 2) : "Deleted the series. Transactions it already made stay.");
      return 0;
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
        show(json, [["Account", "Type", "Balance", "Currency"], ...json.data.map((a) => [a.name, a.type, money(a.balance, a.currency), a.currency])]);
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
        out(values.json ? JSON.stringify(json, null, 2) : `Added ${money(amount, json.currency)} to ${values.account}. ID: ${shortIds([json])[0]}`);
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
        const kind = kindGiven("transaction", "budget");
        const { ledgerId, item, path } = await target(kind, rest.slice(1));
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
      case "scheduled": {
        const { id } = await ledger();
        const { json } = await api("GET", `/ledgers/${id}/scheduled-transactions`);
        const rows = [...json.data].sort((a, b) => (a.next_date ?? "9999").localeCompare(b.next_date ?? "9999"));
        const ids = shortIds(rows);
        show(json, [["ID", ...SCHEDULED_COLUMNS], ...rows.map((s, i) => [ids[i], ...scheduledRow(s)])]);
        return 0;
      }
      case "skip": {
        // "skip scheduled Rent" reads naturally too.
        const words = rest[0] === "scheduled" && rest.length > 1 ? rest.slice(1) : rest;
        if (!words[0]?.trim()) throw new Error("Use: skip PAYEE, with the payee or ID of a scheduled transaction");
        return await skipOrDelete(words, "only");
      }
      case "delete": {
        const kind = kindGiven("transaction", "budget", "scheduled");
        if (kind === "scheduled") return await skipOrDelete(rest.slice(1), "series");
        const { ledgerId, item, path } = await target(kind, rest.slice(1));
        const { row, columns } = KINDS[kind];
        say(table([columns, row(item)]));
        if (item.transfer_id && !item.transfer_id.startsWith("split-")) say("This is one side of a transfer. The other side goes too.");
        if (item.has_attachment) say("The bill attached to it goes too.");

        const schedules = item.recurrence_id ? (await api("GET", `/ledgers/${ledgerId}/scheduled-transactions`)).json.data : [];
        const repeating = schedules.some((s) => s.id === item.recurrence_id);
        if (values.series && !repeating) throw new Error(`This ${kind} does not come from a schedule. Leave out --series.`);
        let choice = values.series ? "series" : "only";
        if (repeating && !values.yes && !values.series) {
          say("It comes from a schedule.");
          choice = await chooseSeries("o", "Only this one", "Delete series: this one, and it never comes back", "Add --yes to delete only this one, and --series to delete its schedule too.");
        } else if (!(await confirm(values.series ? "Delete this and its series?" : `Delete this ${kind}?`))) choice = null;
        if (!choice) return unchanged();
        await api("DELETE", path, { query: { series: choice === "series" ? true : undefined } });
        out(values.json ? JSON.stringify(item, null, 2) : choice === "series" ? "Deleted, with its series. Earlier transactions stay." : "Deleted.");
        return 0;
      }
      case "api": {
        const [method, path, body] = rest;
        if (!method || !path?.startsWith("/")) throw new Error("Use: api METHOD /path [JSON]");
        // ":ledger" saves looking up the ID; any other request needs no ledger.
        const filled = /\/:ledger(?=[/?]|$)/.test(path) ? path.replace("/:ledger", `/${(await ledger()).id}`) : path;
        const url = new URL(filled, "http://local");
        const reply = await api(method.toUpperCase(), url.pathname, {
          query: Object.fromEntries(url.searchParams),
          body: body === undefined && !values.file ? undefined : { ...parseJson(body), ...(values.file && fileFields(values.file, url.pathname, readFile)) },
          bytes: Boolean(values.out),
        });
        if (values.out) {
          try {
            writeFile(values.out, reply.bytes);
          } catch (error) {
            throw new Error(error.code === "EEXIST" ? `${values.out} already exists. Choose another name.` : `Could not save ${values.out}: ${error.message}`);
          }
          out(`Saved ${values.out}.`);
          return 0;
        }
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
