import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SidebarProvider, SidebarTrigger, useSidebar } from "./sidebar";

const State = () => <p data-testid="state">{useSidebar().state}</p>;

const renderSidebar = () =>
  render(
    <SidebarProvider>
      <SidebarTrigger />
      <State />
    </SidebarProvider>,
  );

describe("sidebar open state", () => {
  beforeEach(() => window.localStorage.clear());

  it("opens with labels by default", () => {
    renderSidebar();
    expect(screen.getByTestId("state")).toHaveTextContent("expanded");
  });

  it("remembers a collapsed choice for the next visit", async () => {
    const first = renderSidebar();
    await userEvent.click(
      screen.getByRole("button", { name: "Show or hide the menu" }),
    );
    expect(screen.getByTestId("state")).toHaveTextContent("collapsed");
    first.unmount();

    renderSidebar();
    expect(screen.getByTestId("state")).toHaveTextContent("collapsed");
  });

  it("remembers an open choice too", async () => {
    window.localStorage.setItem("sidebar:state", "true");
    renderSidebar();
    expect(screen.getByTestId("state")).toHaveTextContent("expanded");
  });
});
