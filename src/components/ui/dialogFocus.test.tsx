import * as React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

/*
 * Windows here open from a plain button that sets state (no Radix Trigger).
 * Radix then had nothing to return focus to, so Escape left it on the page
 * body and a keyboard user lost their place.
 */

function Opener({
  children,
}: {
  children: (props: OpenerProps) => React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {children({ open, setOpen })}
    </>
  );
}
interface OpenerProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const openAndEscape = async () => {
  const user = userEvent.setup();
  const opener = screen.getByRole("button", { name: "Open" });
  await user.click(opener);
  await user.keyboard("{Escape}");
  return opener;
};

describe("focus returns to the button that opened a window", () => {
  it("Dialog", async () => {
    render(
      <Opener>
        {({ open, setOpen }) => (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add</DialogTitle>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        )}
      </Opener>,
    );
    const opener = await openAndEscape();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("AlertDialog", async () => {
    render(
      <Opener>
        {({ open, setOpen }) => (
          <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogContent>
              <AlertDialogTitle>Sure?</AlertDialogTitle>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </Opener>,
    );
    const opener = await openAndEscape();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("Sheet", async () => {
    render(
      <Opener>
        {({ open, setOpen }) => (
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent>
              <SheetTitle>Menu</SheetTitle>
            </SheetContent>
          </Sheet>
        )}
      </Opener>,
    );
    const opener = await openAndEscape();
    expect(opener).toHaveFocus();
  });

  it("a handler passed in can still cancel the return", async () => {
    render(
      <Opener>
        {({ open, setOpen }) => (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent onCloseAutoFocus={(event) => event.preventDefault()}>
              <DialogTitle>Add</DialogTitle>
            </DialogContent>
          </Dialog>
        )}
      </Opener>,
    );
    const opener = await openAndEscape();
    expect(opener).not.toHaveFocus();
  });
});
