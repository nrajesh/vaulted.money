import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ResetDataDialog from "./ResetDataDialog";

const open = () => {
  const onConfirm = vi.fn();
  const onSaveBackup = vi.fn();
  render(
    <ResetDataDialog
      isOpen
      onOpenChange={vi.fn()}
      onConfirm={onConfirm}
      onSaveBackup={onSaveBackup}
    />,
  );
  return { onConfirm, onSaveBackup };
};

describe("Reset data dialog", () => {
  it("keeps a safety copy unless the person unticks it", async () => {
    const { onConfirm } = open();
    await userEvent.click(screen.getByRole("button", { name: "Reset data" }));
    expect(onConfirm).toHaveBeenCalledWith(true);
  });

  it("can erase everything", async () => {
    const { onConfirm } = open();
    await userEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByText(/safety copies too/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reset data" }));
    expect(onConfirm).toHaveBeenCalledWith(false);
  });

  it("offers a backup file first, without resetting", async () => {
    const { onConfirm, onSaveBackup } = open();
    await userEvent.click(
      screen.getByRole("button", { name: "Save a backup file first" }),
    );
    expect(onSaveBackup).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
