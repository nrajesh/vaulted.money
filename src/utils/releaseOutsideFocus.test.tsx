import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Chrome warned "Blocked aria-hidden on an element because its descendant
// retained focus" when a menu opened while the search box still had focus:
// the menu hides the rest of the page before it takes focus itself.
describe("opening a menu with the mouse", () => {
  it("lets go of the focus another control still had", () => {
    render(
      <>
        <input aria-label="Search" />
        <DropdownMenu>
          <DropdownMenuTrigger>Ledger</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Home</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </>,
    );
    const search = screen.getByLabelText("Search");
    search.focus();
    expect(document.activeElement).toBe(search);

    fireEvent.pointerDown(screen.getByText("Ledger"), {
      button: 0,
      pointerType: "mouse",
    });

    expect(document.activeElement).not.toBe(search);
  });

  it("keeps focus that is already on the menu button", () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Ledger</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Home</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const trigger = screen.getByText("Ledger");
    trigger.focus();
    fireEvent.pointerDown(trigger, { button: 0, pointerType: "mouse" });
    expect(screen.getByRole("menu")).toBeTruthy();
  });
});
