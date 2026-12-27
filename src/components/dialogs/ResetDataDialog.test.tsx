import { afterEach, describe, expect, it, vi } from "vitest";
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

afterEach(() => vi.unstubAllGlobals());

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

  it("says a file is saved first, and offers the button only when erasing", async () => {
    vi.stubGlobal("showDirectoryPicker", vi.fn());
    open();
    const button = { name: "Save a backup file first" };
    expect(screen.getByText(/backup file is saved first/)).toBeInTheDocument();
    expect(screen.queryByRole("button", button)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("button", button)).toBeInTheDocument();
  });

  it("offers a backup file by hand where no folder can be chosen", async () => {
    const { onConfirm, onSaveBackup } = open();
    await userEvent.click(
      screen.getByRole("button", { name: "Save a backup file first" }),
    );
    expect(onSaveBackup).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
