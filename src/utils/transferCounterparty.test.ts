import { describe, expect, it } from "vitest";
import {
  buildTransferCounterparts,
  transferCounterpartyAccount,
} from "./transferCounterparty";

const rows = [
  { id: "a", transfer_id: "t1", account: "Checking" },
  { id: "b", transfer_id: "t1", account: "Savings" },
  { id: "c", transfer_id: "split-1", account: "Checking" },
  { id: "d", transfer_id: undefined, account: "Checking" },
];

describe("transferCounterpartyAccount", () => {
  it("names the other account of a linked pair", () => {
    expect(transferCounterpartyAccount(rows[0], rows)).toBe("Savings");
    expect(transferCounterpartyAccount(rows[1], rows)).toBe("Checking");
  });
  it("is null for split groups, plain rows and a missing other leg", () => {
    expect(transferCounterpartyAccount(rows[2], rows)).toBeNull();
    expect(transferCounterpartyAccount(rows[3], rows)).toBeNull();
    expect(transferCounterpartyAccount(rows[0], [rows[0]])).toBeNull();
  });
  it("builds a lookup that skips split groups", () => {
    const map = buildTransferCounterparts(rows);
    expect(map.get("t1")).toHaveLength(2);
    expect(map.has("split-1")).toBe(false);
  });
});

describe("a repeating transfer", () => {
  it("finds the other account, not the next occurrence of its own", () => {
    const series = [
      { id: "a1", transfer_id: "r", account: "Reserve" },
      { id: "a2", transfer_id: "r", account: "Reserve" },
      { id: "b1", transfer_id: "r", account: "Checking" },
    ];
    expect(transferCounterpartyAccount(series[0], series)).toBe("Checking");
    expect(transferCounterpartyAccount(series[2], series)).toBe("Reserve");
  });
});
