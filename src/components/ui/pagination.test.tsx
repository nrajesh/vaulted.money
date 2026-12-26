import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "./pagination";

const renderPager = (onPrevious: () => void, onNext: () => void) =>
  render(
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious onClick={onPrevious} disabled />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext onClick={onNext} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>,
  );

describe("Pagination", () => {
  it("offers real buttons that work from the keyboard", async () => {
    const onNext = vi.fn();
    renderPager(vi.fn(), onNext);

    await userEvent.tab();
    expect(
      screen.getByRole("button", { name: "Go to next page" }),
    ).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("disables the button when there is no page to go to", async () => {
    const onPrevious = vi.fn();
    renderPager(onPrevious, vi.fn());

    const previous = screen.getByRole("button", {
      name: "Go to previous page",
    });
    expect(previous).toBeDisabled();
    await userEvent.click(previous, { pointerEventsCheck: 0 });
    expect(onPrevious).not.toHaveBeenCalled();
  });
});
