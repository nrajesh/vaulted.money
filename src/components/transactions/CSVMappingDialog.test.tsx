import { beforeAll, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import CSVMappingDialog from "./CSVMappingDialog";
import type { Ledger } from "@/types/dataProvider";

const ledgers = [{ id: "a", name: "Family", currency: "EUR" }] as Ledger[];

const renderDialog = (
  props: Partial<ComponentProps<typeof CSVMappingDialog>> = {},
) =>
  render(
    <CSVMappingDialog
      isOpen
      onClose={vi.fn()}
      file={new File(["Date,Amount\n2026-01-01,-1"], "t.csv")}
      requiredHeaders={["Date", "Amount"]}
      onConfirm={vi.fn()}
      {...props}
    />,
  );

const destination = (value: string | null) => ({
  ledgers,
  value,
  onChange: vi.fn(),
});

const mode = () =>
  screen.queryByRole("radio", { name: "Replace transactions" });
const tidy = () =>
  screen.getByRole("checkbox", { name: "Remove unused payees & categories" });
const next = () => screen.getByRole("button", { name: /next|map columns/i });

describe("CSVMappingDialog import choices", () => {
  it("has no destination for the open ledger, with Add and tidy-up off", () => {
    renderDialog();
    expect(screen.queryByText("Into")).toBeNull();
    expect(screen.getByRole("radio", { name: "Add" })).toBeChecked();
    expect(mode()).not.toBeChecked();
    expect(tidy()).not.toBeChecked();
  });

  it("will not go on until a destination is chosen", () => {
    renderDialog({ destination: destination(null) });
    expect(screen.getByText("Into")).toBeInTheDocument();
    expect(next()).toBeDisabled();
  });

  it("hides Add and Replace for a new ledger", () => {
    renderDialog({ destination: destination("new") });
    expect(mode()).toBeNull();
    expect(tidy()).toBeInTheDocument();
  });

  it("offers Add and Replace for an existing ledger", async () => {
    const user = userEvent.setup();
    renderDialog({ destination: destination("a") });
    await user.click(mode()!);
    expect(mode()).toBeChecked();
  });
});

describe("CSVMappingDialog amount sign", () => {
  // jsdom lacks what the Radix dropdown calls when it opens.
  beforeAll(() => {
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => {};
  });

  const signList = () =>
    screen.getByRole("combobox", { name: "Amount sign convention" });

  it("starts on Negative for a file with negative amounts, but can be changed", async () => {
    const user = userEvent.setup();
    const file = new File(["Date,Amount\n2026-01-01,-1"], "t.csv");
    const view = renderDialog({ file });
    await waitFor(() => expect(signList()).toHaveTextContent("Negative is"));
    expect(signList()).toBeEnabled();
    expect(screen.queryByText(/enforced|entered as/i)).toBeNull();

    await user.click(signList());
    await user.click(
      screen.getByRole("option", { name: "Positive is expense (100)" }),
    );

    // Re-reading the file (a parent re-render hands over new props) must not
    // undo the person's choice.
    view.rerender(
      <CSVMappingDialog
        isOpen
        onClose={vi.fn()}
        file={file}
        requiredHeaders={["Date", "Amount"]}
        onConfirm={vi.fn()}
      />,
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(signList()).toHaveTextContent("Positive is expense (100)");
  });
});
