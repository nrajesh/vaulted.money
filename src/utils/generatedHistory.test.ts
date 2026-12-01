import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { recordGenerated } from "./generatedHistory";
import { undoRun } from "./changeHistory";

const dp = new LocalDataProvider();

const schedule = (vendor: string) =>
  dp.addScheduledTransaction({
    user_id: "l1",
    account: "Checking",
    vendor,
    category: "Bills",
    amount: -10,
    currency: "EUR",
    date: "2027-01-15",
    frequency: "Monthly",
  });

const budget = (category: string) =>
  dp.addBudget({
    user_id: "l1",
    category_id: category,
    category_name: category,
    target_amount: 100,
    currency: "EUR",
    start_date: "2026-11-01",
    end_date: null,
    frequency: "Monthly",
  });

beforeEach(async () => {
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
});

describe("history of generated schedules and budgets", () => {
  it("records only what the generator created and undoes it", async () => {
    await schedule("Existing");
    const runId = await recordGenerated(
      dp,
      {
        ledgerId: "l1",
        action: "generate_schedules",
        created: ["Gym"],
      },
      async () => {
        await schedule("Gym");
        await schedule("From elsewhere");
      },
    );
    const run = (await dp.getChangeRun(runId!))!;
    expect(run.rows.map((r) => [r.vendor, r.item, r.kind])).toEqual([
      ["Gym", "schedule", "added"],
    ]);

    expect(await undoRun(dp, run.id)).toEqual({ undone: 1, skipped: 0 });
    const left = await dp.getScheduledTransactions("l1");
    expect(left.map((s) => s.vendor).sort()).toEqual([
      "Existing",
      "From elsewhere",
    ]);
  });

  it("leaves a budget that was edited since", async () => {
    const runId = await recordGenerated(
      dp,
      {
        ledgerId: "l1",
        action: "generate_budgets",
        created: ["Food", "Fuel"],
      },
      async () => {
        await budget("Food");
        await budget("Fuel");
      },
    );
    const food = (await dp.getBudgetsWithSpending("l1")).find(
      (b) => b.category_name === "Food",
    )!;
    await dp.updateBudget({ ...food, target_amount: 250 });

    expect(await undoRun(dp, runId!)).toEqual({ undone: 1, skipped: 1 });
    const left = await dp.getBudgetsWithSpending("l1");
    expect(left.map((b) => b.category_name)).toEqual(["Food"]);
  });

  it("keeps what was made before a failure", async () => {
    await expect(
      recordGenerated(
        dp,
        { ledgerId: "l1", action: "generate_schedules", created: ["Gym"] },
        async () => {
          await schedule("Gym");
          throw new Error("disk full");
        },
      ),
    ).rejects.toThrow("disk full");
    const [run] = await dp.listChangeRuns("l1");
    expect(run).toMatchObject({ outcome: "failed", error: "disk full" });
    expect(run.rows).toHaveLength(1);
  });
});
