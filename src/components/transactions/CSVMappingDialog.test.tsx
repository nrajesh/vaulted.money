import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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
