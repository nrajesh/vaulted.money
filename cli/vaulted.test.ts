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
  const raw =
    typeof reply.body === "string"
      ? reply.body
      : JSON.stringify(reply.body ?? null);
  return {
    ok: reply.status < 400,
    status: reply.status,
    text: async () => raw,
  };
};

const vaulted = async (...argv: string[]) => {
  const out: string[] = [];
  const err: string[] = [];
  const code = await run(argv, {
    fetchImpl,
    env: { VM_TOKEN: "t" },
    now: new Date(2026, 11, 25, 12),
    out: (line: string) => out.push(line),
    err: (line: string) => err.push(line),
  });
  return { code, out: out.join("\n"), err: err.join("\n") };
};

describe("vaulted command line", () => {
  beforeEach(async () => {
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
});
