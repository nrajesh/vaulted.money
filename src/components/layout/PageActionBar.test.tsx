import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PageActionBar } from "./PageActionBar";

describe("PageActionBar", () => {
  it("shows the primary action and tucks the rest into Actions", async () => {
    const onAdd = vi.fn();
    const onExport = vi.fn();
    render(
      <PageActionBar
        primary={{ id: "add", label: "Add account", onSelect: onAdd }}
        secondary={[
          { id: "dedupe", label: "De-duplicate", onSelect: vi.fn() },
          {
            id: "export",
            label: "Export CSV",
            description: "Save this list as a CSV file",
            onSelect: onExport,
          },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Add account" }));
    expect(onAdd).toHaveBeenCalled();
    expect(screen.queryByText("Export CSV")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Actions" }));
    const item = await screen.findByRole("menuitem", { name: "Export CSV" });
    expect(item).toHaveAccessibleDescription("Save this list as a CSV file");
    await userEvent.click(item);
    expect(onExport).toHaveBeenCalled();
  });

  it("keeps a lone extra action as a plain button", () => {
    render(
      <PageActionBar
        primary={{ id: "add", label: "Create budget", onSelect: vi.fn() }}
        secondary={[{ id: "smart", label: "Smart Create", onSelect: vi.fn() }]}
      />,
    );
    expect(screen.getByRole("button", { name: "Smart Create" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Actions" })).toBeNull();
  });

  it("can leave the primary action to the floating + button on phones", () => {
    render(
      <PageActionBar
        hidePrimaryOnPhone
        primary={{ id: "add", label: "Add transaction", onSelect: vi.fn() }}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Add transaction" }).className,
    ).toContain("hidden md:inline-flex");
  });
});

describe("PageActionBar on a phone header", () => {
  const bar = (container: HTMLElement) =>
    container.firstElementChild as HTMLElement;

  it("sizes a bar with one button to the button, so it can share the title's row", () => {
    const { container } = render(
      <PageActionBar
        besideTitleOnPhone
        menuLabel="Export"
        secondary={[
          { id: "pdf", label: "PDF", onSelect: vi.fn() },
          { id: "csv", label: "CSV", onSelect: vi.fn() },
        ]}
      />,
    );
    expect(bar(container)).toHaveAttribute("data-lone-button");
    expect(bar(container).className).toContain("ml-auto");
    expect(bar(container).className).not.toContain("w-full");
  });

  it("counts the menu as one button, and the hidden primary as none", () => {
    const { container } = render(
      <PageActionBar
        besideTitleOnPhone
        hidePrimaryOnPhone
        primary={{ id: "add", label: "Add transaction", onSelect: vi.fn() }}
        secondary={[
          { id: "a", label: "A", onSelect: vi.fn() },
          { id: "b", label: "B", onSelect: vi.fn() },
        ]}
      />,
    );
    expect(bar(container)).toHaveAttribute("data-lone-button");
  });

  it("stays full width unless the page opts in (Transactions keeps its row)", () => {
    const { container } = render(
      <PageActionBar
        hidePrimaryOnPhone
        primary={{ id: "add", label: "Add transaction", onSelect: vi.fn() }}
        secondary={[
          { id: "a", label: "A", onSelect: vi.fn() },
          { id: "b", label: "B", onSelect: vi.fn() },
        ]}
      />,
    );
    expect(bar(container)).not.toHaveAttribute("data-lone-button");
    expect(bar(container).className).toContain("w-full");
  });

  it("keeps a bar full width when its page has not opted in", () => {
    const { container } = render(
      <PageActionBar
        primary={{ id: "add", label: "Add account", onSelect: vi.fn() }}
        secondary={[{ id: "x", label: "Export", onSelect: vi.fn() }]}
      />,
    );
    expect(bar(container)).not.toHaveAttribute("data-lone-button");
    expect(bar(container).className).toContain("w-full");
  });

  it("lets the header row wrap on phones instead of stacking", () => {
    const css = readFileSync(
      path.join(process.cwd(), "src/globals.css"),
      "utf8",
    );
    const rule = css.slice(css.indexOf(".app-page-header-row {"));
    const body = rule.slice(0, rule.indexOf("}"));
    expect(body).toContain("flex-wrap");
    expect(body).not.toContain("flex-col");
    // From 640px up the title and bar stay on one line.
    expect(body).toContain("sm:flex-nowrap");
  });
});

describe("the add action on phones", () => {
  it("floats as a + button that keeps its name", () => {
    render(
      <PageActionBar
        primary={{ id: "add", label: "Add account", onSelect: vi.fn() }}
      />,
    );
    const button = screen.getByRole("button", { name: "Add account" });
    expect(button).toHaveAttribute("data-floating-add");
    expect(button.className).toContain("max-md:fixed");
  });

  it("lets the menu share the title row, as the + is not in it", () => {
    const { container } = render(
      <PageActionBar
        besideTitleOnPhone
        primary={{ id: "add", label: "Add account", onSelect: vi.fn() }}
        secondary={[{ id: "x", label: "Export", onSelect: vi.fn() }]}
      />,
    );
    expect(container.firstElementChild).toHaveAttribute("data-lone-button");
  });
});

describe("PageActionBar with alwaysMenu", () => {
  it("keeps a lone extra action inside Actions", () => {
    render(
      <PageActionBar
        alwaysMenu
        secondary={[{ id: "auto", label: "Auto-Schedule", onSelect: vi.fn() }]}
      />,
    );
    expect(
      screen.getByRole("button", { name: /actions/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Auto-Schedule")).not.toBeInTheDocument();
  });
});
