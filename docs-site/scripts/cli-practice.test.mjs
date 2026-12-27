/**
 * The practice terminal on the "Command line" page: it must answer like the
 * real app, run every example the page offers a "Try it" button for, and write
 * commands a shell reads back correctly.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs as nodeParseArgs } from "node:util";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { handleApiRequest } from "@/api/handleRequest";
import { run } from "../../cli/vaulted.mjs";
import { ACCOUNTS, BUDGETS, practiceId, practiceTransactions } from "../src/data/practiceBooks.mjs";
import { API_TASKS, buildCommand, practiceCommands, splitWords, TASKS } from "../src/scripts/cli/commands.mjs";
import { parseArgs } from "../src/scripts/cli/node-stand-ins.mjs";
import { createPractice } from "../src/scripts/cli/practice.mjs";
import vaultedCli from "../src/plugins/vaulted-cli.mjs";

const guide = readFileSync(resolve(__dirname, "../../cli/README.md"), "utf8");
const examples = [...guide.matchAll(/^```bash\n([\s\S]*?)^```/gm)].map((match) => practiceCommands(match[1])).filter(Boolean);

describe("practice books", () => {
  const dataProvider = new LocalDataProvider();
  const call = (method, path, query = {}, body) => handleApiRequest({ method, path, query, body }, { dataProvider });

  beforeEach(async () => {
    await db.open();
    await Promise.all(db.tables.map((table) => table.clear()));
  });

  it("answer every command as the app does", async () => {
    const { body: ledger } = await call("POST", "/api/v1/ledgers", {}, { name: "Home Budget", currency: "EUR" });
    const base = `/api/v1/ledgers/${ledger.id}`;
    const saved = [];
    for (const account of ACCOUNTS) saved.push(await call("POST", `${base}/accounts`, {}, account));
    const categories = new Set(practiceTransactions(new Date()).map((tx) => tx.category));
    for (const name of categories) saved.push(await call("POST", `${base}/categories`, {}, { name }));
    for (const tx of practiceTransactions(new Date())) saved.push({ path: "transactions", ...(await call("POST", `${base}/transactions`, {}, tx)) });
    for (const { category_name, ...budget } of BUDGETS) saved.push({ path: "budgets", ...(await call("POST", `${base}/budgets`, {}, { category: category_name, ...budget })) });
    expect(saved.map((reply) => reply.status).filter((status) => status !== 201)).toEqual([]);

    const fetchImpl = async (url, { method, body }) => {
      const reply = await call(method, url.pathname, Object.fromEntries(url.searchParams), body && JSON.parse(body));
      return { ok: reply.status < 400, status: reply.status, text: async () => JSON.stringify(reply.body ?? null) };
    };
    const app = async (line) => {
      const lines = [];
      const print = (text) => lines.push(text);
      const code = await run(splitWords(line).slice(1), {
        fetchImpl,
        env: { VM_TOKEN: "t" },
        out: print,
        err: print,
        ask: async (question) => {
          print(`${question} [y/N] y`);
          return true;
        },
      });
      return { ok: code === 0, text: lines.join("\n") };
    };

    // The app gives out random IDs: use its own ones for it, and compare without them.
    const appIds = new Map();
    const made = (path) => saved.filter((reply) => reply.path === path).map((reply) => reply.body.id);
    made("transactions").forEach((id, i) => appIds.set(practiceId("a", i + 1).slice(0, 8), id));
    made("budgets").forEach((id, i) => appIds.set(practiceId("b", i + 1).slice(0, 8), id));
    const forApp = (line) => line.replace(/\b[ab][0-9a-f]{7}\b/g, (id) => appIds.get(id) ?? id);
    const withoutIds = (text) => text.replace(/\b[0-9a-f]{8}\b/g, "(an ID)");

    const practice = createPractice();
    const rows = ({ ok, text }) => ({ ok, lines: withoutIds(text).split("\n").sort() }); // the app lists budgets in no fixed order
    const lines = [
      ...examples.flat().filter((line) => !line.includes(" api ")),
      "vaulted transactions --from 2026-02-30",
      "vaulted transactions --limit many",
      "vaulted transactions --account nobody",
      "vaulted add --account New --payee A --category B --amount 5 --date 2026-13-01",
      "vaulted add --account New --payee A --category B --amount 5",
      "vaulted accounts",
      "vaulted accounts --ledger other",
      "vaulted add --amount 5",
      "vaulted edit transaction a3c6ef36 --account Holiday --payee Cafe --category Trips --date 2026-01-02 --note Hi --amount -9",
      "vaulted edit transaction a3c6ef36 --date 2026-02-30",
      "vaulted transactions --account Holiday",
      "vaulted accounts",
      "vaulted edit budget b3c6ef36 --amount 90",
      "vaulted edit budget Utilities --amount 0",
      "vaulted edit budget Utilities --payee X",
      "vaulted delete budget utilities",
      "vaulted delete budget utilities",
      "vaulted budgets",
    ];
    for (const line of lines) expect(rows(await practice.run(line)), line).toEqual(rows(await app(forApp(line))));
  });
});

describe("practice terminal", () => {
  it("runs every example that gets a Try it button", async () => {
    expect(examples.length).toBeGreaterThan(8);
    const practice = createPractice();
    for (const line of examples.flat()) expect(await practice.run(line), line).toMatchObject({ ok: true });
  });

  it("explains what it cannot do", async () => {
    const practice = createPractice();
    for (const line of ["vaulted accounts | jq .", 'vaulted api GET "/ledgers/$LEDGER"', "vaulted accounts > file"]) {
      expect((await practice.run(line)).text, line).toContain("one vaulted command at a time");
    }
    expect((await practice.run("ls")).text).toContain("Only vaulted commands");
    expect((await practice.run("vaulted api GET /reports")).text).toContain("practice books cannot answer");
  });

  it("asks before deleting when somebody can answer", async () => {
    const practice = createPractice();
    const before = await practice.run("vaulted budgets");
    const asked = [];
    const answer = (yes) => ({
      ask: async (question, shown) => {
        asked.push(question, shown);
        return yes;
      },
    });
    expect(await practice.run("vaulted delete budget Fun", answer(false))).toEqual({ ok: false, text: "Nothing was deleted." });
    expect(asked[0]).toBe("Delete this budget? [y/N]");
    expect(asked[1]).toContain("60.00");
    expect(await practice.run("vaulted budgets")).toEqual(before);
    expect(await practice.run("vaulted delete budget Fun", answer(true))).toEqual({ ok: true, text: "Deleted." });
    expect((await practice.run("vaulted budgets")).text).not.toContain("Fun");
  });

  it("starts over on request", async () => {
    const practice = createPractice();
    const before = await practice.run("vaulted accounts");
    await practice.run('vaulted add --account "Joint Checking" --payee A --category B --amount -1');
    expect(await practice.run("vaulted accounts")).not.toEqual(before);
    practice.reset();
    expect(await practice.run("vaulted accounts")).toEqual(before);
  });

  it("leaves no Node code in the bundled tool", () => {
    const plugin = vaultedCli();
    const tool = resolve(__dirname, "../../cli/vaulted.mjs");
    const { code } = plugin.transform(readFileSync(tool, "utf8"), tool);
    expect(code).not.toContain("process.argv");
    expect(plugin.resolveId("node:fs", "/elsewhere.mjs")).toBeNull();
  });
});

describe("reading options", () => {
  const options = { payee: { type: "string" }, json: { type: "boolean" }, help: { type: "boolean", short: "h" } };
  const attempt = (parse, args) => {
    try {
      const { values, positionals } = parse({ args, options, allowPositionals: true });
      return { values: { ...values }, positionals };
    } catch {
      return "refused";
    }
  };
  it.each([
    [["add", "--payee", "A B", "--json"]],
    [["--payee=-x", "add"]],
    [["--payee", "-x"]],
    [["--payee"]],
    [["--nope"]],
    [["--json=1"]],
    [["-h"]],
    [["-x"]],
    [["--constructor"]],
    [["a", "--", "--json"]],
  ])("matches Node for %j", (args) => {
    expect(attempt(parseArgs, args)).toEqual(attempt(nodeParseArgs, args));
  });
});

describe("command builder", () => {
  const awkward = { payee: `Bo's "Big" $5 \\ \`Deli\``, note: "-starts with a dash", category: "Food & fun", amount: "-4.50" };

  it("only offers options the tool has", async () => {
    const help = (await createPractice().run("vaulted --help")).text;
    for (const task of TASKS) {
      expect(help).toContain(`  ${task.command} `);
      for (const field of task.fields) if (!field.argument) expect(help).toContain(`--${field.name} `);
    }
  });

  it("starts from commands the practice terminal can run", async () => {
    for (const task of TASKS) {
      const values = Object.fromEntries(task.fields.map((field) => [field.name, field.value]));
      if (task.command === "edit transaction") values.amount = "-5.20";
      const line = buildCommand(task.command, values);
      expect(await createPractice().run(line), line).toMatchObject({ ok: true });
    }
    expect(buildCommand("delete budget", { id: "Food & Fun", ledger: "Home" })).toBe('vaulted delete budget "Food & Fun" --ledger Home');
  });

  it.skipIf(process.platform === "win32")("writes values a real shell and the practice terminal both read back", () => {
    const words = ["add", `--payee`, awkward.payee, `--note=${awkward.note}`, "--category", awkward.category, "--amount", "-4.50"];
    const line = buildCommand("add", awkward);
    expect(splitWords(line).slice(1)).toEqual(words);
    const seen = execFileSync("sh", ["-c", `vaulted() { printf '%s\\n' "$@"; }; ${line}`], { encoding: "utf8" });
    expect(seen.trimEnd().split("\n")).toEqual(words);
  });

  it("writes the api commands of the guide's table", () => {
    const typed = { ledger_id: "L", id: "ID", name: "Main Account", amount: "-45", category: "Food", target_amount: "400" };
    // Compared as words, so spaces inside the JSON don't matter.
    const words = (line) => splitWords(line.replaceAll("$LEDGER", "L")).map((word) => (word.startsWith("{") ? JSON.stringify(JSON.parse(word)) : word));
    const inGuide = [...guide.matchAll(/\| `(vaulted api [^`]+)` \|/g)].map((match) => words(match[1]).join(" "));
    for (const command of ["rename an account", "delete an account", "change a scheduled transaction", "delete a scheduled transaction", "create a budget", "list scheduled transactions", "see the settings"]) {
      expect(inGuide).toContain(words(buildCommand(command, typed)).join(" "));
    }
    expect(buildCommand("rename a payee", { ledger_id: "L", id: "7", name: "Bo's Deli" }, { shell: "powershell", json: true })).toBe(
      `vaulted api PATCH /ledgers/L/vendors/7 '{"name":"Bo''s Deli"}'`,
    );
    expect(buildCommand("report income-expense", { ledger_id: "L", from: "2026-03-01", format: "csv" })).toBe(
      'vaulted api GET "/ledgers/L/reports/income-expense?from=2026-03-01&format=csv"',
    );
    expect(buildCommand("report net-worth", { ledger_id: "L" })).toBe("vaulted api GET /ledgers/L/reports/net-worth");
    expect(buildCommand("skip a scheduled date", { ledger_id: "L", id: "7", date: "2026-04-01" })).toBe(
      `vaulted api POST /ledgers/L/scheduled-transactions/7/skip '{"date":"2026-04-01"}'`,
    );
    expect(buildCommand("change the language", { language: "nl" })).toBe(`vaulted api PATCH /settings '{"language":"nl"}'`);
    expect(buildCommand("delete a category", {})).toBe("vaulted api DELETE /ledgers/LEDGER_ID/categories/ID");
    expect(new Set([...TASKS, ...API_TASKS].map((task) => task.command)).size).toBe(TASKS.length + API_TASKS.length);
  });

  it("quotes for PowerShell and leaves empty options out", () => {
    expect(buildCommand("add", { payee: "Bo's $5 Deli", note: " " }, { shell: "powershell", json: true })).toBe(
      "vaulted add --payee 'Bo''s $5 Deli' --json",
    );
  });
});
