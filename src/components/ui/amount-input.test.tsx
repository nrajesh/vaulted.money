import * as React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { AmountInput } from "./amount-input";

/*
 * The Add transaction form starts with the number 0. It used to show as a real
 * "0", so typing 5 gave "05": a ten-times mistake waiting to happen.
 */

function Harness({ start }: { start: number }) {
  // Like the form: what is typed stays a string, the starting value is a number.
  const [value, setValue] = React.useState<number | string>(start);
  return (
    <AmountInput
      aria-label="Amount"
      placeholder="0.00"
      value={value}
      onChange={(event) => setValue(event.target.value)}
    />
  );
}

describe("AmountInput", () => {
  it("shows the hint, not a '0', while the form holds the starting 0", () => {
    render(<Harness start={0} />);
    const input = screen.getByLabelText("Amount") as HTMLInputElement;
    expect(input.value).toBe("");
    expect(input).toHaveAttribute("placeholder", "0.00");
  });

  it("typing 5 gives 5, and 12.34 gives 12.34", async () => {
    const user = userEvent.setup();
    render(<Harness start={0} />);
    const input = screen.getByLabelText("Amount") as HTMLInputElement;
    await user.click(input);
    await user.keyboard("5");
    expect(input.value).toBe("5");
    await user.clear(input);
    await user.keyboard("12.34");
    expect(input.value).toBe("12.34");
  });

  it("keeps a typed zero, so 0.5 can be written", async () => {
    const user = userEvent.setup();
    render(<Harness start={0} />);
    const input = screen.getByLabelText("Amount") as HTMLInputElement;
    await user.click(input);
    await user.keyboard("0.5");
    expect(input.value).toBe("0.5");
  });

  it("selects an existing amount on focus, so typing replaces it", async () => {
    const user = userEvent.setup();
    render(<Harness start={12.34} />);
    const input = screen.getByLabelText("Amount") as HTMLInputElement;
    expect(input.value).toBe("12.34");
    await user.tab();
    expect(document.activeElement).toBe(input);
    await user.keyboard("7");
    expect(input.value).toBe("7");
  });
});
