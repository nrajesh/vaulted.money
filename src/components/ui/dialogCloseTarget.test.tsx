import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/*
 * The close button in the corner of every dialog used to be a 16px icon.
 * It is now a 44px target (11 x 0.25rem), the same size as the sheet's,
 * and the header leaves room so a long title never runs under it.
 */
describe("dialog close button", () => {
  it("is a 44px tap target with a name", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>A long dialog title</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    const close = screen.getByRole("button", { name: "Close" });
    expect(close).toHaveClass("h-11", "w-11");
    expect(screen.getByText("A long dialog title").parentElement).toHaveClass(
      "pr-10",
    );
  });
});
