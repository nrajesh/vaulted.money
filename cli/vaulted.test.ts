import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { handleApiRequest } from "@/api/handleRequest";
import type { ApiRequest } from "@/api/http";
// @ts-expect-error plain ESM module without types
import { run } from "./vaulted.mjs";

/** The command-line tool against the real router and Dexie. */
const dataProvider = new LocalDataProvider();

/** Stands in for the desktop app's HTTP server. */
const fetchImpl = async (url: URL, init: { method: string; body?: string }) => {
  const reply = await handleApiRequest(
    {
      method: init.method,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      body: init.body ? JSON.parse(init.body) : undefined,
    } as ApiRequest,
    { dataProvider },
  );
  const raw = reply.file
    ? Buffer.from(reply.file.content, reply.file.encoding ?? "utf8")
    : Buffer.from(JSON.stringify(reply.body ?? null));
  return {
    ok: reply.status < 400,
    status: reply.status,
    text: async () => raw.toString(),
    arrayBuffer: async () => new Uint8Array(raw).buffer,
  };
};

/** What the person answers to "are you sure?", and what they were asked. */
let answer: string | null = "";
let questions: string[] = [];

/** The files on this "computer". */
const files = new Map<string, Buffer>();

const vaulted = async (...argv: string[]) => {
  const out: string[] = [];
  const err: string[] = [];
  const code = await run(argv, {
    fetchImpl,
    env: { VM_TOKEN: "t" },
    now: new Date(2026, 11, 25, 12),
    out: (line: string) => out.push(line),
    err: (line: string) => err.push(line),
    ask: async (question: string) => {
      questions.push(question);
      return answer;
    },
    readFile: (name: string) => {
      const content = files.get(name);
      if (!content) throw new Error("no such file");
      return content;
    },
    writeFile: (name: string, bytes: Uint8Array) => {
      if (files.has(name))
        throw Object.assign(new Error("exists"), { code: "EEXIST" });
      files.set(name, Buffer.from(bytes));
    },
  });
  return { code, out: out.join("\n"), err: err.join("\n") };
};

describe("vaulted command line", () => {
  beforeEach(async () => {
    answer = "";
    questions = [];
    await db.open();
    await Promise.all(db.tables.map((t) => t.clear()));
    await dataProvider.addLedger({
      name: "Home",
      currency: "EUR",
      icon: "wallet",
      short_name: "",
    });
  });

  it("adds a transaction and lists it with the account balance", async () => {
    const added = await vaulted(
      "add",
      "--account",
      "Bank",
      "--payee",
      "Corner Bakery",
      "--category",
      "Food",
      "--amount",
      "-4.5",
    );
    expect(added).toMatchObject({ code: 0, err: "" });

    const list = await vaulted("transactions", "--search", "bakery");
    expect(list.out).toContain("2026-12-25");
    expect(list.out).toContain("Corner Bakery");
    expect(list.out).toContain("-4.50");

    const accounts = await vaulted("accounts");
    expect(accounts.out).toMatch(/Bank\s+Checking\s+-4\.50\s+EUR/);
  });

  it("shows a balance with the decimals its currency has", async () => {
    await dataProvider.addLedger({
      name: "Gulf",
      currency: "KWD",
      icon: "wallet",
      short_name: "",
    });
    const add = (amount: string) =>
      vaulted(
        ...["add", "--ledger", "Gulf", "--account", "Main", "--payee", "Shop"],
        ...["--category", "Food", "--amount", amount],
      );
    expect((await add("-1.234")).out).toContain("Added -1.234");
    await add("-2.002");
    const accounts = await vaulted("accounts", "--ledger", "Gulf");
    expect(accounts.out).toMatch(/-3\.236\s+KWD/);
  });

  it("asks which ledger when there are several", async () => {
    await dataProvider.addLedger({
      name: "Studio",
      currency: "USD",
      icon: "wallet",
      short_name: "",
    });
    const unclear = await vaulted("accounts");
    expect(unclear.code).toBe(1);
    expect(unclear.err).toContain("Home, Studio");
    expect((await vaulted("accounts", "--ledger", "studio")).code).toBe(0);
  });

  it("prints JSON for scripts and reports errors with a failing code", async () => {
    const ledgers = await vaulted("ledgers", "--json");
    expect(JSON.parse(ledgers.out).data[0].name).toBe("Home");

    const missing = await vaulted("add", "--account", "Bank");
    expect(missing.code).toBe(1);
    expect(missing.err).toContain("--payee");

    const unknown = await vaulted("fly");
    expect(unknown.code).toBe(1);
    expect(unknown.err).toContain("Usage");
  });

  it("reaches any other endpoint", async () => {
    const reply = await vaulted("api", "GET", "/ledgers");
    expect(JSON.parse(reply.out).data).toHaveLength(1);
  });

  const ledgerId = async () =>
    JSON.parse((await vaulted("ledgers", "--json")).out).data[0].id as string;
  const add = async (payee: string, amount: string, ...more: string[]) =>
    JSON.parse(
      (
        await vaulted(
          "add",
          ...["--account", "Bank", "--payee", payee, "--category", "Food"],
          ...["--amount", amount, "--json", ...more],
        )
      ).out,
    );
  const addBudget = async (category: string) => {
    const path = `/ledgers/${await ledgerId()}/categories`;
    await vaulted("api", "POST", path, JSON.stringify({ name: category }));
    return JSON.parse(
      (
        await vaulted(
          "api",
          "POST",
          `/ledgers/${await ledgerId()}/budgets`,
          JSON.stringify({ category, target_amount: 400 }),
        )
      ).out,
    );
  };

  it("changes only what was asked and shows before and after", async () => {
    const tx = await add("Corner Bakery", "-4.5", "--note", "Bread");
    const shown = (await vaulted("transactions")).out;
    const id = tx.id.slice(0, 8);
    expect(shown).toContain(id);

    const edited = await vaulted("edit", "transaction", id, "--amount", "-5.2");
    expect(edited).toMatchObject({ code: 0, err: "" });
    expect(edited.out).toMatch(/Was .*-4\.50/);
    expect(edited.out).toMatch(/Now .*-5\.20/);
    expect(await dataProvider.getTransactionById(tx.id)).toMatchObject({
      amount: -5.2,
      vendor: "Corner Bakery",
      remarks: "Bread",
      date: tx.date,
    });
  });

  it("takes on the currency of the account a transaction moves to", async () => {
    const tx = await add("Corner Bakery", "-4.5");
    await vaulted(
      "api",
      "POST",
      `/ledgers/${await ledgerId()}/accounts`,
      '{"name":"Dollars","currency":"USD"}',
    );
    await vaulted("edit", "transaction", tx.id, "--account", "Dollars");
    expect(await dataProvider.getTransactionById(tx.id)).toMatchObject({
      account: "Dollars",
      currency: "USD",
    });
  });

  it("refuses an edit that makes no sense and leaves the books alone", async () => {
    const tx = await add("Corner Bakery", "-4.5");
    await addBudget("Food");
    for (const [words, message] of [
      [["edit", "transaction", tx.id], "Say what to change"],
      [["edit", "transaction", tx.id, "--amount", ""], "must be a number"],
      [["edit", "transaction", "zzzzzzzz", "--amount", "1"], "No transaction"],
      [["edit", "transaction", tx.id.slice(0, 3), "--amount", "1"], "No tr"],
      [["edit", "transaction"], "Use: edit transaction ID"],
      [["edit", "account", "Bank", "--amount", "1"], "Use: edit"],
      [["edit", "budget", "Food", "--payee", "X"], "--payee"],
      [["edit", "budget", "Food", "--amount", "-3"], "more than zero"],
      [["edit", "budget", "Eating", "out", "--amount", "3"], '"Eating out"'],
    ] as [string[], string][]) {
      const reply = await vaulted(...words);
      expect(reply.code, words.join(" ")).toBe(1);
      expect(reply.err, words.join(" ")).toContain(message);
    }
    expect((await dataProvider.getTransactionById(tx.id))?.amount).toBe(-4.5);
  });

  it("changes a budget's target by name", async () => {
    await addBudget("Food");
    const edited = await vaulted("edit", "budget", "food", "--amount", "450");
    expect(edited.out).toMatch(/Was .*400\.00/);
    expect(edited.out).toMatch(/Now .*450\.00/);
    expect((await vaulted("budgets")).out).toContain("450.00");
  });

  it("deletes only after a yes, or with --yes", async () => {
    const tx = await add("Corner Bakery", "-4.5");
    const no = await vaulted("delete", "transaction", tx.id);
    expect(no.code).toBe(1);
    expect(no.out).toContain("Corner Bakery");
    expect(no.out).toContain("Nothing was changed.");
    expect(await dataProvider.getTransactionById(tx.id)).toBeTruthy();

    answer = "y";
    expect((await vaulted("delete", "transaction", tx.id)).out).toContain(
      "Deleted.",
    );
    expect(await dataProvider.getTransactionById(tx.id)).toBeFalsy();
    expect(questions).toHaveLength(2);

    await addBudget("Food");
    const json = await vaulted("delete", "budget", "Food", "--yes", "--json");
    expect(JSON.parse(json.out).category_name).toBe("Food");
    expect(questions).toHaveLength(2);
    expect((await vaulted("budgets")).out).toBe("Nothing to show.");
  });

  it("says that both sides of a transfer go", async () => {
    for (const name of ["Bank", "Savings"]) {
      const path = `/ledgers/${await ledgerId()}/accounts`;
      await vaulted(
        "api",
        "POST",
        path,
        JSON.stringify({ name, currency: "EUR" }),
      );
    }
    const { outgoing } = JSON.parse(
      (
        await vaulted(
          "api",
          "POST",
          `/ledgers/${await ledgerId()}/transactions/transfer`,
          '{"from_account":"Bank","to_account":"Savings","amount":20,"date":"2026-12-01"}',
        )
      ).out,
    );
    const reply = await vaulted("delete", "transaction", outgoing.id, "-y");
    expect(reply.out).toContain("The other side goes too.");
    expect(await dataProvider.getTransactions(await ledgerId())).toEqual([]);
  });

  it("never guesses between two that fit", async () => {
    const tx = await add("Corner Bakery", "-4.5");
    for (const id of ["abcdef12-1", "abcdef12-2"]) {
      await db.transactions.add({ ...tx, id });
      await db.budgets.add({
        ...(await addBudget(id)),
        id: `b-${id}`,
        category_name: "Twin",
      });
    }
    answer = "y";
    const transaction = await vaulted("delete", "transaction", "abcdef12");
    expect(transaction.code).toBe(1);
    expect(transaction.err).toContain("fits 2 transactions");
    expect(transaction.err).toContain("abcdef12-2");
    const budget = await vaulted("delete", "budget", "twin");
    expect(budget.err).toContain("fits 2 budgets");
    expect(await dataProvider.getTransactions(await ledgerId())).toHaveLength(
      3,
    );
    expect(questions).toEqual([]);
  });

  it("does what the guide's edit and delete table says", async () => {
    const guide = readFileSync(resolve(__dirname, "README.md"), "utf8");
    const section = guide
      .split("### Edit or delete anything else")[1]
      .split("### Schedules, reports and settings")[0];
    const rows = [
      ...section.matchAll(
        /`vaulted api (\w+) \/ledgers\/:ledger\/([\w-]+)(\/ID)?(?: '(.+?)')?`/g,
      ),
    ];
    expect(rows).toHaveLength(7);
    const base = "/ledgers/:ledger";
    const api = async (method: string, path: string, body?: string) => {
      const words = ["api", method, base + path, ...(body ? [body] : [])];
      const reply = await vaulted(...words);
      expect(reply, words.join(" ")).toMatchObject({ code: 0, err: "" });
      return JSON.parse(reply.out);
    };
    for (const [, method, kind, one, body] of rows) {
      await api("POST", "/accounts", '{"name":"Old Bank","currency":"EUR"}');
      await add("Old Bakery", "-4.5");
      await addBudget("Food");
      await api(
        "POST",
        "/scheduled-transactions",
        '{"date":"2027-01-01","amount":-40,"account":"Bank","vendor":"Rent","category":"Home","frequency":"1m"}',
      );
      const id = one && `/${(await api("GET", `/${kind}`)).data.at(-1).id}`;
      const result = await api(method, `/${kind}${id ?? ""}`, body);
      if (body)
        expect(result).toMatchObject(
          JSON.parse(body.replace('"category"', '"category_name"')),
        );
      else expect(result).toBeNull();
      for (const table of db.tables) {
        if (table.name !== "ledgers") await table.clear();
      }
    }
  });

  it("does what the guide's schedules, reports and settings table says", async () => {
    const guide = readFileSync(resolve(__dirname, "README.md"), "utf8");
    const section = guide
      .split("### Schedules, reports and settings")[1]
      .split("## Recipes")[0];
    const commands = [
      ...section.matchAll(/`vaulted api (\w+) "?([^\s"]+)"?(?: '(.+?)')?`/g),
    ];
    expect(commands).toHaveLength(7);
    const language = JSON.parse((await vaulted("api", "GET", "/settings")).out)
      .language as string;
    for (const [, method, path, body] of commands) {
      const words = ["api", method, path, ...(body ? [body] : [])];
      const reply = await vaulted(...words);
      expect(reply, words.join(" ")).toMatchObject({ code: 0, err: "" });
    }
    const [schedule] = await dataProvider.getScheduledTransactions(
      await ledgerId(),
    );
    expect(schedule).toMatchObject({ vendor: "Harbour Rentals", amount: -980 });
    await vaulted("api", "PATCH", "/settings", JSON.stringify({ language }));

    const csv = await vaulted(
      "api",
      "GET",
      `/ledgers/${await ledgerId()}/reports/trends?format=csv`,
    );
    expect(csv.code).toBe(0);
    expect(csv.out).not.toContain("{");
  });

  describe("schedules", () => {
    const addRent = async (extra = {}) =>
      JSON.parse(
        (
          await vaulted(
            "api",
            "POST",
            `/ledgers/${await ledgerId()}/scheduled-transactions`,
            JSON.stringify({
              date: "2090-01-31",
              frequency: "1m",
              amount: -900,
              account: "Bank",
              vendor: "Harbour Rentals",
              category: "Housing",
              ...extra,
            }),
          )
        ).out,
      );
    const left = () => db.scheduled_transactions.toArray();

    it("lists them with their next dates", async () => {
      await addRent();
      await addRent({ vendor: "Gym", frequency: "2w", date: "2089-01-01" });
      const { out } = await vaulted("scheduled");
      expect(out).toMatch(/2090-01-31\s+every month\s+Bank\s+Harbour Rentals/);
      expect(out.indexOf("Gym")).toBeLessThan(out.indexOf("Harbour"));
      expect(out).toContain("every 2 weeks");
    });

    it.each([[["skip"]], [["delete", "scheduled"]]])(
      "asks the same question for %j",
      async (words) => {
        await addRent();
        const run = () => vaulted(...words, "harbour rentals");
        expect(await run()).toMatchObject({ code: 1 });
        expect(questions[0]).toContain("Skip date: only 2090-01-31");
        expect(questions[0]).toContain("Delete series");
        expect((await left())[0].ignored_dates).toEqual([]);

        answer = "d";
        expect((await run()).out).toContain(
          "Skipped 2090-01-31. The next date is 2090-02-28.",
        );
        answer = "s";
        expect((await run()).out).toContain("Deleted the series.");
        expect(await left()).toEqual([]);
      },
    );

    it("needs no question with --yes, and each command does its own thing", async () => {
      await addRent();
      answer = null;
      const refused = await vaulted("skip", "Harbour Rentals");
      expect(refused.code).toBe(1);
      expect(refused.err).toContain("Add --yes");
      questions = [];

      await vaulted("skip", "Harbour Rentals", "--yes", "--date", "2090-02-28");
      expect((await left())[0].ignored_dates).toEqual(["2090-02-28"]);
      const wrong = await vaulted(
        ...["skip", "Harbour Rentals", "--yes", "--date", "2090-02-27"],
      );
      expect(wrong.err).toContain("not one of its dates");

      await vaulted("delete", "scheduled", "Harbour Rentals", "--yes");
      expect(await left()).toEqual([]);
      expect(questions).toEqual([]);
    });

    it("has nothing to skip on a one-time schedule", async () => {
      await addRent({ frequency: "One-time" });
      expect((await vaulted("skip", "Harbour Rentals")).err).toContain(
        "no date to skip",
      );
      answer = "y";
      await vaulted("delete", "scheduled", "Harbour Rentals");
      expect(questions).toEqual(["Delete this scheduled transaction? [y/N]"]);
      expect(await left()).toEqual([]);
    });

    it("offers the series when deleting a transaction it made", async () => {
      const make = async () =>
        JSON.parse(
          (
            await vaulted(
              "api",
              "POST",
              `/ledgers/${await ledgerId()}/transactions`,
              '{"date":"2026-12-01","amount":-20,"account":"Bank","vendor":"Gym","category":"Fun","recurrence_frequency":"Monthly"}',
            )
          ).out,
        ).id as string;
      answer = "o";
      await vaulted("delete", "transaction", await make());
      expect(questions[0]).toContain("Only this one");
      expect(await left()).toHaveLength(1);

      answer = "s";
      const both = await vaulted("delete", "transaction", await make());
      expect(both.out).toContain("with its series");
      expect(await left()).toHaveLength(1);

      questions = [];
      await vaulted("delete", "transaction", await make(), "--yes");
      expect(await left()).toHaveLength(2);
      await vaulted("delete", "transaction", await make(), "--series", "-y");
      expect(await left()).toHaveLength(2);
      expect(questions).toEqual([]);
      expect(await db.transactions.count()).toBe(0);

      const plain = await add("Corner Bakery", "-4.5");
      const no = await vaulted("delete", "transaction", plain.id, "--series");
      expect(no.err).toContain("does not come from a schedule");
    });
  });

  it("fills in the ledger's ID in an api path", async () => {
    await vaulted(
      "api",
      "POST",
      "/ledgers/:ledger/vendors",
      '{"name": "Deli"}',
    );
    const listed = await vaulted("api", "GET", "/ledgers/:ledger/vendors");
    expect(listed.out).toContain('"Deli"');
    await dataProvider.addLedger({
      name: "Work",
      currency: "EUR",
      icon: "wallet",
      short_name: "",
    });
    const unclear = await vaulted("api", "GET", "/ledgers/:ledger/vendors");
    expect(unclear.err).toContain("--ledger");
    const work = ["--ledger", "work"];
    const other = await vaulted(
      "api",
      "GET",
      "/ledgers/:ledger/vendors",
      ...work,
    );
    expect(other.out).not.toContain("Deli");
    expect((await vaulted("api", "GET", "/ledgers")).code).toBe(0);
  });

  it("sends and saves files byte for byte", async () => {
    files.clear();
    const pdf = Buffer.concat([
      Buffer.from("%PDF-1.4\n"),
      Buffer.from([0, 255, 200, 10]),
    ]);
    files.set("bill.pdf", pdf);
    files.set("payees.csv", Buffer.from("Vendor Name\nCafé\n"));
    const added = await vaulted(
      ..."add --account Bank --payee Deli --category Food --amount -4 --json".split(
        " ",
      ),
    );
    const path = `/ledgers/:ledger/transactions/${JSON.parse(added.out).id}/attachment`;
    expect(
      await vaulted("api", "PUT", path, "--file", "bill.pdf"),
    ).toMatchObject({ code: 0 });
    const saved = await vaulted("api", "GET", path, "--out", "copy.pdf");
    expect(saved.out).toBe("Saved copy.pdf.");
    expect(files.get("copy.pdf")).toEqual(pdf);
    const again = await vaulted("api", "GET", path, "--out", "copy.pdf");
    expect(again).toMatchObject({ code: 1, out: "" });
    expect(again.err).toContain("already exists");

    const payees = "/ledgers/:ledger/vendors/import";
    await vaulted("api", "POST", payees, "--file", "payees.csv");
    const listed = await vaulted("api", "GET", "/ledgers/:ledger/vendors");
    expect(listed.out).toContain("Café");
    const missing = await vaulted("api", "POST", payees, "--file", "nope.csv");
    expect(missing.err).toContain("Could not read nope.csv");
  });

  it("explains JSON it cannot read", async () => {
    const { code, err } = await vaulted(
      "api",
      "POST",
      "/ledgers/:ledger/vendors",
      "{name: Deli}",
    );
    expect(code).toBe(1);
    expect(err).toContain("must be JSON in single quotes");
  });
});
