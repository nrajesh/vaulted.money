import * as React from "react";
import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useDuplicateImportCheck } from "./useDuplicateImportCheck";

const stored = {
  date: "2026-03-01T12:00:00.000Z",
  account: "Checking",
  vendor: "Shop",
  amount: -5,
};
const fresh = { ...stored, vendor: "New shop" };

type Check = ReturnType<typeof useDuplicateImportCheck>["check"];
const hook: { check?: Check } = {};
const Harness = ({ onReady }: { onReady: (check: Check) => void }) => {
  const { check, duplicateDialog } = useDuplicateImportCheck();
  React.useEffect(() => onReady(check), [check, onReady]);
  return <>{duplicateDialog}</>;
};
const keep = (check: Check) => {
  hook.check = check;
};

const start = (rows: (typeof stored)[]) => {
  render(<Harness onReady={keep} />);
  let answer!: Promise<(typeof stored)[] | null>;
  act(() => {
    answer = hook.check!(rows, rows, [stored]);
  });
  return answer;
};

describe("useDuplicateImportCheck", () => {
  it("passes a file with nothing already stored straight through", async () => {
    await expect(start([fresh])).resolves.toEqual([fresh]);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it.each([
    ["Skip those", [fresh]],
    ["Import all", [stored, fresh]],
    ["Cancel", null],
  ])("does what %s says", async (button, expected) => {
    const answer = start([stored, fresh]);
    expect(screen.getByRole("alertdialog")).toHaveTextContent("1 of 2");
    await userEvent.click(screen.getByRole("button", { name: button }));
    await expect(answer).resolves.toEqual(expected);
  });
});
