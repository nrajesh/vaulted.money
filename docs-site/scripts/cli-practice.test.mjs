/**
 * The practice terminal on the "Command line" page: it must
 * run every example the page offers a "Try it" button for and
 * every task of the form, and write commands a shell reads back correctly.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs as nodeParseArgs } from "node:util";
import { describe, expect, it } from "vitest";
import { routes } from "@/api/routes";
import { ALL_TASKS, buildCommand, GROUPS, practiceCommands, splitWords } from "../src/scripts/cli/commands.mjs";
import { parseArgs } from "../src/scripts/cli/node-stand-ins.mjs";
import { createPractice } from "../src/scripts/cli/practice.mjs";
import vaultedCli from "../src/plugins/vaulted-cli.mjs";

const guide = readFileSync(resolve(__dirname, "../../cli/README.md"), "utf8");
const examples = [...guide.matchAll(/^```bash\n([\s\S]*?)^```/gm)].map((match) => practiceCommands(match[1])).filter(Boolean);

const OWN = ALL_TASKS.filter((task) => !task.method);
/** The command a task starts with, before anybody changes the form. */
const asShown = (task) => {
  const values = Object.fromEntries(task.fields.map((field) => [field.name, field.type === "date" && field.required ? "2027-02-01" : field.value]));
  return buildCommand(task.command, values);
};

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
    expect((await practice.run("vaulted api POST /currencies/refresh-rates")).text).toContain("never goes online");
    expect((await practice.run("vaulted api POST /ledgers/:ledger/bills/read --file bill.pdf")).text).toContain("In your own terminal");
    expect((await practice.run("vaulted api POST /ledgers/:ledger/accounts/import --file mine.csv")).text).toContain("only has transactions.csv");
  });

  it("asks before deleting when somebody can answer", async () => {
    const practice = createPractice();
    const before = await practice.run("vaulted budgets");
    const asked = [];
    const answer = (typed) => ({
      ask: async (question, shown) => {
        asked.push(question, shown);
        return typed;
      },
    });
    expect(await practice.run("vaulted delete budget Fun", answer(""))).toEqual({ ok: false, text: "Nothing was changed." });
    expect(asked[0]).toBe("Delete this budget? [y/N]");
    expect(asked[1]).toContain("60.00");
    expect(await practice.run("vaulted budgets")).toEqual(before);
    expect(await practice.run("vaulted delete budget Fun", answer("y"))).toEqual({ ok: true, text: "Deleted." });
    expect((await practice.run("vaulted budgets")).text).not.toContain("Fun");
  });

  it("offers to skip the date or delete the series, as the app does", async () => {
    const practice = createPractice();
    const answer = (typed) => ({ ask: async (question) => (expect(question).toMatch(/Skip date[^]*Delete series/), typed) });
    const listed = async () => (await practice.run("vaulted scheduled")).text;
    const before = await listed();
    expect(await practice.run('vaulted skip "Riverside Gym"', answer(""))).toMatchObject({ ok: false, text: "Nothing was changed." });
    expect(await listed()).toBe(before);
    expect((await practice.run('vaulted delete scheduled "Riverside Gym"', answer("d"))).text).toContain("The next date is");
    expect(await listed()).toContain("Riverside Gym");
    expect(await practice.run('vaulted skip "Riverside Gym"', answer("s"))).toMatchObject({ ok: true });
    expect(await listed()).not.toContain("Riverside Gym");
  });

  it("keeps a saved file until it starts over", async () => {
    const practice = createPractice();
    const restore = "vaulted api POST /backups/import '{\"confirm_replace\":true}' --file mine.json";
    expect((await practice.run("vaulted api GET /backups/export --out mine.json")).text).toBe("Saved mine.json.");
    expect((await practice.run("vaulted api GET /backups/export --out mine.json")).text).toContain("already exists");
    expect(await practice.run(restore)).toMatchObject({ ok: true });
    practice.reset();
    expect(await practice.run(restore)).toMatchObject({ ok: false });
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

  it("points the app's code away from the page's storage, network and language", () => {
    const plugin = vaultedCli();
    const source = 'localStorage.setItem("a", b); window.sessionStorage.clear(); fetch(url); document.documentElement.lang = x; my.fetch(); refetch();';
    const { code } = plugin.transform(source, resolve(__dirname, "../../src/anything.ts"));
    expect(code).toBe(
      'globalThis.vaultedPractice.localStorage.setItem("a", b); globalThis.vaultedPractice.sessionStorage.clear(); globalThis.vaultedPractice.fetch(url); globalThis.vaultedPractice.lang = x; my.fetch(); refetch();',
    );
    expect(plugin.transform(source, resolve(__dirname, "../src/scripts/viewer.ts"))).toBeNull();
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
    for (const task of OWN) {
      expect(help).toContain(`  ${task.run ?? task.command} `);
      for (const field of task.fields) if (!field.argument) expect(help).toMatch(new RegExp(`--${field.name}\\b`));
    }
  });

  it("starts every task from a command that works", async () => {
    for (const task of ALL_TASKS) {
      const line = asShown(task);
      expect(await createPractice().run(line), line).toMatchObject({ ok: !task.realOnly });
    }
    expect(new Set(ALL_TASKS.map((task) => task.command)).size).toBe(ALL_TASKS.length);
  }, 60_000);

  it("covers every part of the API", () => {
    // "/ledgers/:ledgerId/budgets/:budgetId" belongs to "budgets", ".../budgets/history" to "budgets/history".
    const part = (path) =>
      path.replace(/^\/ledgers\/:\w+(?=\/)/, "").split("/").filter((piece) => piece && !/^[:{]/.test(piece)).join("/");
    const covered = new Set([
      ...["ledgers", "accounts", "transactions", "budgets", "scheduled-transactions", "scheduled-transactions/skip"],
      ...ALL_TASKS.filter((task) => task.method).map((task) => part(task.path).replace(/^reports\/.+/, "reports")),
    ]);
    // The form has another way to do these, or they only make sense inside a program.
    const elsewhere = ["openapi.json", "transactions/bulk", "transactions/clear", "vendors/unused", "categories/unused", "currencies/base", "languages/current", "languages/custom", "ai-providers/api-key"];
    const missing = [...new Set(routes.map((route) => part(route.path)))].filter((name) => !covered.has(name) && !elsewhere.includes(name));
    expect(missing, "add a task for these to GROUPS in src/scripts/cli/commands.mjs").toEqual([]);
  });

  it("offers the same actions in the same order for each thing", () => {
    const order = [/^(List|Show the settings)/, /^Find the ID/, /^Show one/, /^Create/, /^(Rename|Change)/, /^Delete/];
    const things = GROUPS.slice(0, 8);
    for (const { name, tasks } of things) {
      const places = tasks.map(({ label }) => order.findIndex((pattern) => pattern.test(label))).filter((place) => place >= 0);
      expect(places, name).toEqual([...places].sort());
      for (const needed of [0, 3, 4, 5]) expect(places, `${name}: ${order[needed]}`).toContain(needed);
    }
    for (const { name, tasks, more } of GROUPS) {
      const labels = [...tasks, ...more].map(({ label }) => label);
      expect(new Set(labels).size, name).toBe(labels.length);
    }
  });

  it("only leaves the trial run when asked to", () => {
    expect(buildCommand("remove unused vendors", { dry_run: true })).toContain(`'{"dry_run":true}'`);
    expect(buildCommand("remove unused vendors", { dry_run: false })).toContain(`'{"confirm_delete":true}'`);
  });

  it("writes what the options mean", () => {
    expect(buildCommand("delete budget", { id: "Food & Fun", ledger: "Home" })).toBe('vaulted delete budget "Food & Fun" --ledger Home');
  });

  it.skipIf(process.platform === "win32")("writes values a real shell and the practice terminal both read back", () => {
    const words = ["add", `--payee`, awkward.payee, `--note=${awkward.note}`, "--category", awkward.category, "--amount", "-4.50"];
    const line = buildCommand("add", awkward);
    expect(splitWords(line).slice(1)).toEqual(words);
    const seen = execFileSync("sh", ["-c", `vaulted() { printf '%s\\n' "$@"; }; ${line}`], { encoding: "utf8" });
    expect(seen.trimEnd().split("\n")).toEqual(words);
  });

  it("writes api commands", () => {
    expect(buildCommand("rename a payee", { id: "7", name: "Bo's Deli", ledger: "My Home" }, { shell: "powershell", json: true })).toBe(
      `vaulted api PATCH /ledgers/:ledger/vendors/7 '{"name":"Bo''s Deli"}' --ledger "My Home"`,
    );
    expect(buildCommand("report income-expense", { from: "2026-03-01", format: "csv" })).toBe(
      'vaulted api GET "/ledgers/:ledger/reports/income-expense?from=2026-03-01&format=csv"',
    );
    expect(buildCommand("reconcile", { account: "Joint Checking", actual_balance: "3300" })).toBe(
      `vaulted api POST /ledgers/:ledger/accounts/reconcile '{"adjustments":[{"account":"Joint Checking","actual_balance":3300}]}'`,
    );
    expect(buildCommand("attach a bill", { id: "7", file: "my bill.pdf" })).toBe('vaulted api PUT /ledgers/:ledger/transactions/7/attachment --file "my bill.pdf"');
    expect(buildCommand("delete a category", {})).toBe("vaulted api DELETE /ledgers/:ledger/categories/ID");
  });

  it("quotes for PowerShell and leaves empty options out", () => {
    expect(buildCommand("add", { payee: "Bo's $5 Deli", note: " " }, { shell: "powershell", json: true })).toBe(
      "vaulted add --payee 'Bo''s $5 Deli' --json",
    );
  });
});
