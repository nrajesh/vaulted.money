import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeaderTitle } from "./HeaderTitle";

const at = (bottom: number) => () => ({ bottom }) as DOMRect;

describe("HeaderTitle", () => {
  it("shows the page's name once its heading has scrolled out of sight", () => {
    render(
      <>
        <header>
          <HeaderTitle pathname="/scheduled">Vaulted Money</HeaderTitle>
        </header>
        <h1 className="app-page-title">Scheduled transactions</h1>
      </>,
    );
    const header = document.querySelector("header")!;
    const heading = screen.getByRole("heading");
    header.getBoundingClientRect = at(64);
    heading.getBoundingClientRect = at(140);
    act(() => void fireEvent.scroll(window));
    expect(screen.getByText("Vaulted Money")).toBeInTheDocument();

    heading.getBoundingClientRect = at(20);
    act(() => void fireEvent.scroll(window));
    expect(screen.queryByText("Vaulted Money")).not.toBeInTheDocument();
    expect(screen.getAllByText("Scheduled transactions")).toHaveLength(2);
  });
});
