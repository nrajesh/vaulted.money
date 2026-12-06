import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConversationalSearchInput } from "./ConversationalSearchInput";

// cmdk measures its list with these; jsdom has neither.
beforeEach(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});
afterEach(cleanup);

const props = {
  categories: [{ name: "Groceries", slug: "groceries" }],
  accounts: [{ name: "Primary Checking", slug: "primary-checking" }],
  vendors: [{ name: "Starbucks", slug: "starbucks" }],
};

const openAndType = async (text: string) => {
  const onUpdate = vi.fn();
  render(<ConversationalSearchInput onUpdate={onUpdate} {...props} />);
  await userEvent.click(screen.getByRole("combobox"));
  const input = await screen.findByPlaceholderText(/type to filter/i);
  await userEvent.type(input, text);
  return { onUpdate, input };
};

describe("ConversationalSearchInput suggestion", () => {
  it("offers what it understood and applies it only when chosen", async () => {
    const { onUpdate } = await openAndType("starbuks over 20");

    expect(await screen.findByText("Understood as")).toBeInTheDocument();
    expect(
      screen.getByText(/Payee: Starbucks \(matched “starbuks”\)/),
    ).toBeInTheDocument();
    expect(screen.getByText("Over 20")).toBeInTheDocument();
    expect(onUpdate).not.toHaveBeenCalled();

    await userEvent.click(screen.getByText(/Apply all 2/));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0][0]).toMatchObject({
      selectedVendors: ["starbucks"],
      minAmount: 20,
    });
  });

  it("lets the user take just one understood piece", async () => {
    const { onUpdate } = await openAndType("starbuks over 20");
    await userEvent.click(await screen.findByText("Over 20"));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    const update = onUpdate.mock.calls[0][0];
    expect(update).toEqual({ minAmount: 20, maxAmount: undefined });
    expect(update.selectedVendors).toBeUndefined();
  });

  it("does not offer a half-typed word as text", async () => {
    await openAndType("groceries ove");
    expect(await screen.findByText("Category: Groceries")).toBeInTheDocument();
    expect(screen.queryByText(/Text:/)).not.toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText(/type to filter/i), "r ");
    expect(await screen.findByText(/Text: "over"/)).toBeInTheDocument();
  });

  it("lets a named account replace the page's selection, once", async () => {
    const onUpdate = vi.fn();
    render(
      <ConversationalSearchInput
        onUpdate={onUpdate}
        {...props}
        accounts={[
          { name: "Joint Checking", slug: "joint-checking", type: "checking" },
          { name: "Old Checking", slug: "old-checking", type: "checking" },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.type(
      await screen.findByPlaceholderText(/type to filter/i),
      "joint checking over 20 ",
    );
    await userEvent.click(await screen.findByText("Over 20"));
    // Not an account piece: nothing replaces the selection.
    expect(onUpdate.mock.calls[0][1]).toEqual({ replaceAccounts: false });

    await userEvent.click(screen.getByText(/Account: Joint Checking/));
    expect(onUpdate.mock.calls[1][1]).toEqual({ replaceAccounts: true });
  });

  it("keeps offering Search Text after a trailing space", async () => {
    await openAndType("groceries over 20 ");
    expect(await screen.findByText("“groceries over 20 ”")).toBeInTheDocument();
    expect(screen.getAllByText(/Search text/)).toHaveLength(1);
    expect(screen.getByText("Over 20")).toBeInTheDocument();
  });

  it("keeps the other pieces on offer after one is taken", async () => {
    const { onUpdate } = await openAndType("groceries over 20 netflix");
    await userEvent.click(await screen.findByText("Over 20"));

    // The taken piece is gone from the suggestion; the rest stay, popover open.
    expect(screen.queryByText("Over 20")).not.toBeInTheDocument();
    expect(screen.getByText("Category: Groceries")).toBeInTheDocument();
    expect(screen.getByText(/Apply all 1|Understood as/)).toBeInTheDocument();
    expect(onUpdate).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByText("Category: Groceries"));
    expect(onUpdate).toHaveBeenCalledTimes(2);
    expect(onUpdate.mock.calls[1][0]).toEqual({
      selectedCategories: ["groceries"],
    });
  });

  it("applies whatever is left with 'Apply all' and then closes", async () => {
    const { onUpdate } = await openAndType("groceries over 20 starbucks");
    await userEvent.click(await screen.findByText("Over 20"));
    await userEvent.click(screen.getByText(/Apply all 2/));

    expect(onUpdate).toHaveBeenCalledTimes(2);
    expect(onUpdate.mock.calls[1][0]).toEqual({
      selectedCategories: ["groceries"],
      selectedVendors: ["starbucks"],
    });
    expect(screen.queryByText("Understood as")).not.toBeInTheDocument();
  });

  it("says how the filters combine on the heading line, and offers Clear and Done", async () => {
    await openAndType("groceries over 20");
    const heading = (await screen.findByText("Understood as")).closest(
      "[cmdk-group-heading]",
    );
    expect(heading).toHaveTextContent("Understood as · all filters must match");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByText("Understood as")).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText(/type to filter/i)).toHaveValue("");
  });

  it("adds nothing more when two of the same kind are picked", async () => {
    render(
      <ConversationalSearchInput
        onUpdate={vi.fn()}
        {...props}
        vendors={[
          { name: "Starbucks", slug: "starbucks" },
          { name: "Corner Roast", slug: "corner-roast" },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    const input = await screen.findByPlaceholderText(/type to filter/i);
    await userEvent.type(input, "starbucks corner roast");
    await screen.findByText("Understood as");
    expect(screen.queryByText(/either/)).not.toBeInTheDocument();
  });

  it("has the suggestion selected first, so Enter accepts it", async () => {
    const { onUpdate, input } = await openAndType("between 2016 to 2024");

    await screen.findByText("Understood as");
    await waitFor(() =>
      expect(screen.getAllByRole("option")[0]).toHaveAttribute(
        "aria-selected",
        "true",
      ),
    );
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onUpdate).toHaveBeenCalledTimes(1);
    const { dateRange } = onUpdate.mock.calls[0][0];
    expect(dateRange.from.getFullYear()).toBe(2016);
    expect(dateRange.to.getFullYear()).toBe(2024);
  });

  it("keeps a typo-based suggestion off the default Enter choice", async () => {
    await openAndType("starbuks");
    await screen.findByText("Understood as");
    const options = screen.getAllByRole("option");
    expect(options[0]).not.toHaveTextContent("matched");
    expect(options[options.length - 1]).toHaveTextContent("matched");
  });

  it("says 'until' for an open-ended date instead of showing 1900", async () => {
    await openAndType("before 2019");
    expect(await screen.findByText(/Date: until/)).toBeInTheDocument();
    expect(screen.queryByText(/1900/)).not.toBeInTheDocument();
  });

  it("shows no suggestion for plain text", async () => {
    await openAndType("coffee beans");
    expect(screen.queryByText("Understood as")).not.toBeInTheDocument();
    expect(screen.getByText("Search text")).toBeInTheDocument();
    expect(screen.getByText("“coffee beans”")).toBeInTheDocument();
  });
});

describe("ConversationalSearchInput keyboard", () => {
  it("typing after tabbing to the box keeps every letter, spaces included", async () => {
    const user = userEvent.setup();
    render(<ConversationalSearchInput onUpdate={vi.fn()} {...props} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox"));

    await user.keyboard("groceries last month");

    const input = (await screen.findByPlaceholderText(
      /type to filter/i,
    )) as HTMLInputElement;
    expect(input.value).toBe("groceries last month");
    expect(document.activeElement).toBe(input);
  });

  it("a plain space on the box just opens it", async () => {
    const user = userEvent.setup();
    render(<ConversationalSearchInput onUpdate={vi.fn()} {...props} />);
    await user.tab();
    await user.keyboard(" ");
    const input = (await screen.findByPlaceholderText(
      /type to filter/i,
    )) as HTMLInputElement;
    expect(input.value).toBe("");
  });

  it("Enter on Done closes the panel and is not cancelled by the list", async () => {
    const user = userEvent.setup();
    render(<ConversationalSearchInput onUpdate={vi.fn()} {...props} />);
    await user.click(screen.getByRole("combobox"));
    await user.type(await screen.findByPlaceholderText(/type to filter/i), "x");
    const done = await screen.findByRole("button", { name: "Done" });
    done.focus();

    // A real browser clicks a button on Enter only if the keydown was not
    // cancelled. The list used to cancel it (jsdom clicks anyway, so check the
    // event itself as well as the result).
    const cancelled: boolean[] = [];
    const record = (event: KeyboardEvent) => {
      if (event.key === "Enter") cancelled.push(event.defaultPrevented);
    };
    document.body.addEventListener("keydown", record);
    await user.keyboard("{Enter}");
    document.body.removeEventListener("keydown", record);

    expect(cancelled).toEqual([false]);
    expect(screen.queryByPlaceholderText(/type to filter/i)).toBeNull();
  });
});
