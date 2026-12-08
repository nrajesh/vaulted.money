import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AcknowledgmentsPage from "@/pages/AcknowledgmentsPage";

describe("AcknowledgmentsPage", () => {
  it("renders without throwing", () => {
    render(
      <MemoryRouter>
        <AcknowledgmentsPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", {
        name: /open source licenses|acknowledgments/i,
      }),
    ).toBeInTheDocument();
  });

  it("lists at least one dependency", () => {
    render(
      <MemoryRouter>
        <AcknowledgmentsPage />
      </MemoryRouter>,
    );
    // We expect react itself to be in the list
    expect(screen.getAllByText(/react/i).length).toBeGreaterThan(0);
  });
});

describe("AcknowledgmentsPage rows", () => {
  it("opens and closes a licence text in place with a real button", () => {
    render(
      <MemoryRouter>
        <AcknowledgmentsPage />
      </MemoryRouter>,
    );
    const toggle = screen
      .getAllByRole("button")
      .find((button) => button.hasAttribute("aria-expanded"));
    expect(toggle).toBeDefined();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent(/show license text/i);
    fireEvent.click(toggle!);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveTextContent(/hide license text/i);
    const textId = toggle!.getAttribute("aria-controls");
    expect(textId).toBeTruthy();
    expect(document.getElementById(textId!)).not.toBeNull();
    fireEvent.click(toggle!);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById(textId!)).toBeNull();
  });

  it("is a list of rows in a two-column grid, not a stack of cards", () => {
    render(
      <MemoryRouter>
        <AcknowledgmentsPage />
      </MemoryRouter>,
    );
    const list = screen.getByRole("list");
    expect(list.className).toContain("lg:grid-cols-2");
    expect(list.querySelectorAll(":scope > li").length).toBeGreaterThan(10);
  });
});
