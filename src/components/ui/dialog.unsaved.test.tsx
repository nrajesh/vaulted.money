import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Dialog, DialogContent, DialogTitle } from "./dialog";

const open = (unsaved: boolean, onOpenChange: (open: boolean) => void) =>
  render(
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent unsaved={unsaved}>
        <DialogTitle>Form</DialogTitle>
      </DialogContent>
    </Dialog>,
  );

describe("leaving a half-filled form", () => {
  afterEach(() => vi.restoreAllMocks());

  it("asks first, and stays when the answer is no", () => {
    const ask = vi.spyOn(window, "confirm").mockReturnValue(false);
    const onOpenChange = vi.fn();
    open(true, onOpenChange);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    });
    expect(ask).toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("closes without asking when nothing changed", () => {
    const ask = vi.spyOn(window, "confirm");
    const onOpenChange = vi.fn();
    open(false, onOpenChange);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(ask).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
