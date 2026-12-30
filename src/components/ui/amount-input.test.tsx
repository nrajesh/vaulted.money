import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  resetAmountPreferencesCache,
  setAmountPreferences,
} from "@/hooks/useAmountPreferences";
import { AmountInput } from "./amount-input";

/*
 * The Add transaction form starts with the number 0. It used to show as a real
 * "0", so typing 5 gave "05": a ten-times mistake waiting to happen.
 */

const passedOn = vi.fn();

function Harness({
  start = 0,
  ...props
}: { start?: number } & Omit<
  React.ComponentProps<typeof AmountInput>,
  "value" | "onChange"
>) {
  // Like the form: what is typed stays a string, the starting value is a number.
  const [value, setValue] = React.useState<number | string>(start);
  return (
    <>
      <AmountInput
        aria-label="Amount"
        placeholder="0.00"
        {...props}
        value={value}
        onChange={(amount) => {
          passedOn(amount);
          setValue(amount);
        }}
      />
      <button onClick={() => setValue(99)}>Fill in 99</button>
    </>
  );
}

const box = () => screen.getByLabelText("Amount") as HTMLInputElement;

beforeEach(() => {
  localStorage.clear();
  resetAmountPreferencesCache();
  passedOn.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

describe("AmountInput", () => {
  it("shows the hint, not a '0', while the form holds the starting 0", () => {
    render(<Harness />);
    expect(box().value).toBe("");
    expect(box()).toHaveAttribute("placeholder", "0.00");
  });

  it("typing 5 gives 5, and 12.34 gives 12.34", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.keyboard("5");
    expect(box().value).toBe("5");
    await user.clear(box());
    await user.keyboard("12.34");
    expect(box().value).toBe("12.34");
    expect(passedOn).toHaveBeenLastCalledWith("12.34");
  });

  it("keeps a typed zero, so 0.5 can be written", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.keyboard("0.5");
    expect(box().value).toBe("0.5");
  });

  it("selects an existing amount on focus, so typing replaces it", async () => {
    const user = userEvent.setup();
    render(<Harness start={12.34} />);
    expect(box().value).toBe("12.34");
    await user.tab();
    expect(document.activeElement).toBe(box());
    await user.keyboard("7");
    expect(box().value).toBe("7");
  });

  it("reads a comma as the decimal mark, and shows how it was read", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.keyboard("4,5");
    expect(passedOn).toHaveBeenLastCalledWith("4.5");
    await user.clear(box());
    await user.keyboard("1,234");
    expect(passedOn).toHaveBeenLastCalledWith("1234");
    await user.tab();
    expect(box().value).toBe("1234");
  });

  it("follows an amount the form fills in by itself", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.keyboard("5+5");
    await user.click(screen.getByText("Fill in 99"));
    expect(box().value).toBe("99");
  });

  it("drops letters, and a minus where amounts have no sign", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.keyboard("-a7b");
    expect(box().value).toBe("7");
  });

  it("says so when an amount cannot be read, and passes on nothing", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.keyboard("12.50.5");
    expect(passedOn).toHaveBeenLastCalledWith("");
    // Not while typing: 1.234.5 is on its way to 1.234.567.
    expect(screen.queryByRole("status")).toBeNull();
    // A form around it does not save.
    expect(box().checkValidity()).toBe(false);
    await user.tab();
    expect(box().value).toBe("12.50.5");
    expect(screen.getByRole("status")).toHaveTextContent(
      "This amount cannot be read",
    );
    await user.clear(box());
    await user.keyboard("12.50");
    expect(box().checkValidity()).toBe(true);
    expect(passedOn).toHaveBeenLastCalledWith("12.5");
  });

  it("shows how grouped thousands were read", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.keyboard("1.234.567");
    await user.tab();
    expect(box().value).toBe("1234567");
  });

  it("pastes a negative amount after a minus that is already there", async () => {
    const user = userEvent.setup();
    render(<Harness start={-100} negative />);
    await user.click(box());
    box().setSelectionRange(1, 4);
    await user.paste("-50");
    expect(box().value).toBe("-50");
    expect(passedOn).toHaveBeenLastCalledWith("-50");
  });

  it("takes a negative balance where one is allowed", async () => {
    const user = userEvent.setup();
    render(<Harness start={5} negative />);
    await user.click(box());
    await user.keyboard("-250");
    expect(passedOn).toHaveBeenLastCalledWith("-250");
  });
});

describe("a sum in an amount box", () => {
  it("shows the result while typing and passes it on without =", async () => {
    const user = userEvent.setup();
    render(<Harness currency="EUR" />);
    await user.click(box());
    await user.keyboard("12.50+8.20");
    expect(screen.getByRole("status")).toHaveTextContent("= €20.70");
    expect(passedOn).toHaveBeenLastCalledWith("20.7");
    await user.tab();
    expect(box().value).toBe("20.70");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("continues the amount already there when an operator is typed", async () => {
    const user = userEvent.setup();
    render(<Harness start={10} />);
    await user.click(box());
    await user.keyboard("+5=");
    expect(box().value).toBe("15");
  });

  it("passes on nothing for a division by zero or a result under zero", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.keyboard("5/0");
    expect(screen.getByRole("status")).toHaveTextContent("Cannot divide by 0");
    expect(passedOn).toHaveBeenLastCalledWith("");
    await user.clear(box());
    await user.keyboard("5-8");
    expect(screen.getByRole("status")).toHaveTextContent("= -3.00");
    expect(passedOn).toHaveBeenLastCalledWith("");
  });

  it("has no extra keys on a computer", async () => {
    render(<Harness />);
    fireEvent.focus(box());
    expect(screen.queryByRole("group", { name: "Calculator" })).toBeNull();
  });

  it("has a row of keys on a phone, while the box is in use", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.queryByRole("group", { name: "Calculator" })).toBeNull();
    await user.click(box());
    await user.keyboard("6");
    await user.click(screen.getByRole("button", { name: "Times" }));
    // The box keeps the focus, or the phone would close its keypad.
    expect(document.activeElement).toBe(box());
    await user.keyboard("7");
    await user.click(screen.getByRole("button", { name: "Equals" }));
    expect(box().value).toBe("42");
    await user.tab();
    expect(screen.queryByRole("group", { name: "Calculator" })).toBeNull();
  });

  // On an iPhone a tap on selected text opens the copy menu and never places
  // the caret, so not a single digit could be changed.
  it("lets a digit be picked on a phone, and selects it all with a mouse", async () => {
    const selected = () =>
      box().value.slice(box().selectionStart!, box().selectionEnd!);
    const user = userEvent.setup();
    const { unmount } = render(<Harness start={1234} />);
    await user.click(box());
    expect(selected()).toBe("1234");
    unmount();

    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<Harness start={1234} />);
    act(() => box().focus());
    expect(selected()).toBe("");
    await user.type(box(), "9", {
      initialSelectionStart: 1,
      initialSelectionEnd: 2,
    });
    expect(box().value).toBe("1934");
  });

  it("goes to the end when a tap beside the amount enters the box", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<Harness start={500} />);
    const tapBefore = () => {
      box().setSelectionRange(0, 0);
      fireEvent.click(box());
      return box().selectionStart;
    };
    act(() => box().focus());
    expect(tapBefore()).toBe(3);
    expect(tapBefore()).toBe(0);
  });

  it("makes room below the form for the keypad, and takes it away again", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const [top, bottom] = this.matches("[data-testid=form]")
          ? [60, 860]
          : this.matches("[role=group]")
            ? [440, 500]
            : [700, 740];
        return { top, bottom } as DOMRect;
      },
    );
    render(
      <div data-testid="form" style={{ overflowY: "auto" }}>
        <Harness />
      </div>,
    );
    const form = screen.getByTestId("form");
    act(() => box().focus());
    expect(form.style.paddingBottom).toBe("420px");
    // The box's lower edge ends 40px above the row of keys.
    expect(form.scrollTop).toBe(340);
    act(() => box().blur());
    expect(form.style.paddingBottom).toBe("");
    vi.restoreAllMocks();
  });
});

describe("with the decimals filled in", () => {
  beforeEach(() => act(() => setAmountPreferences({ fillDecimals: true })));

  it("puts typed digits in place from the right", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    const seen: string[] = [];
    for (const key of "1234") {
      await user.keyboard(key);
      seen.push(box().value);
    }
    expect(seen).toEqual(["0.01", "0.12", "1.23", "12.34"]);
    await user.keyboard("{Backspace}");
    expect(box().value).toBe("1.23");
    expect(passedOn).toHaveBeenLastCalledWith("1.23");
    await user.keyboard("{Backspace}{Backspace}{Backspace}");
    expect(box().value).toBe("");
  });

  it("keeps the value of a pasted amount", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.paste("€ 1.234,50");
    expect(box().value).toBe("1,234.50");
    expect(passedOn).toHaveBeenLastCalledWith("1234.5");
  });

  it("takes the number after × as it is typed", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(box());
    await user.keyboard("1234*3");
    expect(box().value).toBe("12.34×3");
    expect(passedOn).toHaveBeenLastCalledWith("37.02");
  });

  it("follows the currency, or the number chosen in Settings", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Harness currency="JPY" />);
    await user.click(box());
    await user.keyboard("1234");
    expect(passedOn).toHaveBeenLastCalledWith("1234");
    rerender(<Harness currency="KWD" />);
    await user.clear(box());
    await user.keyboard("1234");
    expect(passedOn).toHaveBeenLastCalledWith("1.234");
    act(() => setAmountPreferences({ decimals: 4 }));
    await user.clear(box());
    await user.keyboard("1234");
    expect(passedOn).toHaveBeenLastCalledWith("0.1234");
  });
});
