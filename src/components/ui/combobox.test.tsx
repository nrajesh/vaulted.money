import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { Combobox } from "./combobox";

/*
 * The pickers (account, payee, category) must work with a keyboard alone:
 * arrow keys move through the options, Enter picks one, Tab accepts what the
 * arrows landed on, and "No ... found" only shows when nothing matches.
 */

// cmdk measures its list with these; jsdom has neither.
beforeEach(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});

const OPTIONS = [
  { value: "checking", label: "Checking" },
  { value: "savings", label: "Savings" },
  { value: "cash", label: "Cash Wallet" },
];

function Harness({
  onCreate,
  initial = "",
}: {
  onCreate?: (value: string) => void;
  initial?: string;
}) {
  const [value, setValue] = React.useState(initial);
  return (
    <div>
      <Combobox
        options={OPTIONS}
        value={value}
        onChange={setValue}
        onCreate={onCreate}
        placeholder="Pick"
        searchPlaceholder="Search accounts..."
        emptyPlaceholder="No account found."
        ariaLabel="Account"
      />
      <output data-testid="chosen">{value}</output>
      <button type="button">After</button>
    </div>
  );
}

const chosen = () => screen.getByTestId("chosen").textContent;

describe("Combobox keyboard use", () => {
  it("arrow keys and Enter pick an option", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    const input = screen.getByPlaceholderText("Search accounts...");
    expect(input).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");

    expect(chosen()).toBe("savings");
    expect(input).toHaveValue("Savings");
    // Focus stays in the field so the keyboard user can carry on.
    expect(document.activeElement).toBe(input);
  });

  it("Enter picks the first match after typing", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.keyboard("cash{Enter}");
    expect(chosen()).toBe("cash");
  });

  it("Tab accepts the option the arrows landed on, then moves on", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    await user.tab();
    expect(chosen()).toBe("cash");
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("Tab after typing a whole name keeps it instead of clearing the text", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.keyboard("savings");
    await user.tab();
    await vi.waitFor(() => expect(chosen()).toBe("savings"));
    expect(screen.getByPlaceholderText("Search accounts...")).toHaveValue(
      "Savings",
    );
  });

  it("an arrow key reopens a list that Escape closed", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    expect(screen.getAllByRole("option")).toHaveLength(3);
    await user.keyboard("{Escape}");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    await user.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("shows every option, not only the chosen one, when a value is set", async () => {
    const user = userEvent.setup();
    render(<Harness initial="checking" />);
    await user.tab();
    expect(screen.getAllByRole("option")).toHaveLength(3);
    // Typing then narrows the list as usual.
    await user.keyboard("sav");
    expect(screen.getAllByRole("option")).toHaveLength(1);
  });

  it("Enter right after tabbing into a filled field keeps its value", async () => {
    const user = userEvent.setup();
    render(<Harness initial="cash" />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(chosen()).toBe("cash");
    expect(screen.getByPlaceholderText("Search accounts...")).toHaveValue(
      "Cash Wallet",
    );
  });

  it("arrows start from the current value, not the first row", async () => {
    const user = userEvent.setup();
    render(<Harness initial="savings" />);
    await user.tab();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(chosen()).toBe("cash");
  });

  it("selects the current text on focus so typing replaces it", async () => {
    const user = userEvent.setup();
    render(<Harness initial="checking" />);
    await user.tab();
    const input = screen.getByPlaceholderText(
      "Search accounts...",
    ) as HTMLInputElement;
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe("Checking".length);
  });
});

describe("Combobox empty message", () => {
  it("is not shown next to valid options", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    expect(screen.getAllByRole("option").length).toBeGreaterThan(0);
    expect(screen.queryByText("No account found.")).not.toBeInTheDocument();
    await user.keyboard("sav");
    expect(screen.queryByText("No account found.")).not.toBeInTheDocument();
  });

  it("is shown when nothing matches", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.keyboard("zzz");
    expect(screen.getByText("No account found.")).toBeInTheDocument();
  });

  it("is replaced by the Create row when creating is allowed", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(<Harness onCreate={onCreate} />);
    await user.tab();
    await user.keyboard("zzz");
    expect(screen.queryByText("No account found.")).not.toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(onCreate).toHaveBeenCalledWith("zzz");
  });
});

describe("Combobox after a pick", () => {
  it.each(["Savings", 'Create "Acme"'])(
    "offers suggestions again on typing after %s was picked",
    async (pick) => {
      const user = userEvent.setup();
      render(<Harness onCreate={vi.fn()} />);
      const input = screen.getByPlaceholderText("Search accounts...");
      await user.type(input, pick === "Savings" ? "Sav" : "Acme");
      await user.click(screen.getByText(pick));
      await user.clear(input);
      await user.type(input, "Cas");
      // Still there once the delayed tidy-up after leaving would have run.
      await new Promise((done) => setTimeout(done, 250));
      expect(input).toHaveValue("Cas");
      expect(screen.getByText("Cash Wallet")).toBeInTheDocument();
      expect(screen.getByText('Create "Cas"')).toBeInTheDocument();
    },
  );
});
