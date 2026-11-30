import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConversationalSearchInput } from "./ConversationalSearchInput";

const open = async (query: string) => {
  render(
    <ConversationalSearchInput
      onUpdate={vi.fn()}
      categories={[]}
      subCategories={[]}
      accounts={[]}
      vendors={[]}
    />,
  );
  await userEvent.click(screen.getByRole("combobox"));
  await userEvent.keyboard(query);
};

// cmdk measures its list, which jsdom cannot.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);
Element.prototype.scrollIntoView = vi.fn();

describe("short amount searches", () => {
  it.each([
    ["=5", /Amount: .*5/],
    [">5", /Over .*5/],
    ["<5", /Under .*5/],
  ])("suggests a filter for %s", async (query, label) => {
    await open(query);
    expect(await screen.findByText(label)).toBeInTheDocument();
  });
});
