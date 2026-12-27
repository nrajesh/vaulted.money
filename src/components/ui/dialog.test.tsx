import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";

const matchPhone = (matches: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));

const onSave = vi.fn();
const onOpenChange = vi.fn();
const open = () =>
  render(
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent
        phoneSheet={{ title: "Edit payee", save: { onClick: onSave } }}
      >
        <DialogHeader>
          <DialogTitle>Edit Payee</DialogTitle>
        </DialogHeader>
        <input aria-label="Name" />
        <DialogFooter>
          <button data-sheet-action="">Save changes</button>
          <button>Delete</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>,
  );

describe("an add or edit window", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("on a phone, has Cancel, the title and Save in a top bar", () => {
    matchPhone(true);
    open();
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    // Its own Save gives way to the bar; anything else stays.
    expect(
      screen.getByRole("button", { name: "Delete" }).parentElement,
    ).toHaveClass("[&>[data-sheet-action]]:hidden");
  });

  it("on a wide screen, is left as it was", () => {
    matchPhone(false);
    open();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });
});
