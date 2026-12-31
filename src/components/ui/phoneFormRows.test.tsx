import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { AmountInput } from "./amount-input";
import { Combobox } from "./combobox";
import { DateInput } from "./date-input";
import { Dialog, DialogContent } from "./dialog";

/*
 * Phone forms put a value beside its label (`.phone-fields` in globals.css). A
 * control inside a box of its own must mark that box, or the value drops below
 * the label with nothing around it: Edit account looked as if it had no fields.
 */
describe("controls in a phone form row", () => {
  it.each([
    ["AmountInput", <AmountInput aria-label="field" value={5} />],
    ["DateInput", <DateInput aria-label="field" value="2026-12-16" />],
    [
      "Combobox",
      <Combobox
        ariaLabel="field"
        placeholder="Currency"
        options={[{ value: "EUR", label: "EUR" }]}
        value="EUR"
        onChange={() => {}}
      />,
    ],
  ])("%s marks the box it draws", (_name, control) => {
    render(<div data-testid="row">{control}</div>);
    expect(screen.getByTestId("row").firstElementChild).toHaveAttribute(
      "data-field-value",
    );
  });

  it("says when a date is not set, and opens the picker from the whole row", () => {
    const { rerender } = render(<DateInput aria-label="End date" value="" />);
    expect(screen.getByText("Not set")).toBeInTheDocument();
    rerender(<DateInput aria-label="End date" value="2026-12-16" />);
    expect(screen.queryByText("Not set")).toBeNull();
    expect(screen.getByText(/16/)).toBeInTheDocument();

    const box = screen.getByLabelText("End date") as HTMLInputElement;
    box.showPicker = vi.fn();
    box.click();
    expect(box.showPicker).not.toHaveBeenCalled();
    box.style.opacity = "0"; // As in a phone form.
    box.click();
    expect(box.showPicker).toHaveBeenCalledOnce();
  });

  it("is used by the phone sheet", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    render(
      <Dialog open>
        <DialogContent phoneSheet={{ title: "Edit account", save: {} }}>
          <AmountInput aria-label="field" value={5} />
        </DialogContent>
      </Dialog>,
    );
    expect(
      screen.getByLabelText("field").closest(".phone-fields"),
    ).not.toBeNull();
    vi.unstubAllGlobals();
  });
});
