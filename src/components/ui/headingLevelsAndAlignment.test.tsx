import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

describe("CardTitle heading level", () => {
  it("is an h3 unless the card says otherwise", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Inside a section</CardTitle>
        </CardHeader>
      </Card>,
    );
    expect(
      screen.getByRole("heading", { level: 3, name: "Inside a section" }),
    ).toBeInTheDocument();
  });

  it("can be an h2, for a card straight under the page title", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle as="h2">Under the page title</CardTitle>
        </CardHeader>
      </Card>,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Under the page title" }),
    ).toBeInTheDocument();
  });
});

describe("dialog, alert and sheet headings", () => {
  it("are left-aligned at every width, never centred", () => {
    render(
      <>
        <Dialog open>
          <DialogContent>
            <DialogHeader data-testid="dialog-header">
              <DialogTitle>Dialog</DialogTitle>
              <DialogDescription>About the dialog</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogHeader data-testid="alert-header">
              <AlertDialogTitle>Alert</AlertDialogTitle>
              <AlertDialogDescription>About the alert</AlertDialogDescription>
            </AlertDialogHeader>
          </AlertDialogContent>
        </AlertDialog>
        <Sheet open>
          <SheetContent>
            <SheetHeader data-testid="sheet-header">
              <SheetTitle>Sheet</SheetTitle>
              <SheetDescription>About the sheet</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      </>,
    );
    for (const id of ["dialog-header", "alert-header", "sheet-header"]) {
      const header = screen.getByTestId(id);
      expect(header).toHaveClass("text-left");
      expect(header.className).not.toMatch(/text-center/);
    }
  });
});
