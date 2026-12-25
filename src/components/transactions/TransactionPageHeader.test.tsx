import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TransactionPageHeader } from "./TransactionPageHeader";

vi.mock("@/components/help/FeatureHint", () => ({
  FeatureHint: () => null,
}));

const renderHeader = (over: Partial<Record<string, () => void>> = {}) => {
  const props = {
    onImportClick: vi.fn(),
    onExportClick: vi.fn(),
    onDetectTransfers: vi.fn(),
    onCheckTransfers: vi.fn(),
    onAddTransaction: vi.fn(),
    onCleanUpDuplicates: vi.fn(),
    onShowHistory: vi.fn(),
    onBulkCategorize: vi.fn(),
    isBulkCategorizeEnabled: true,
    fileInputRef: { current: null },
    onFileChange: vi.fn(),
    ...over,
  };
  const view = render(<TransactionPageHeader {...props} />);
  return { ...view, props };
};

describe("TransactionPageHeader", () => {
  it("lets the lone Actions button share the title's row on phones", () => {
    const { container } = renderHeader();
    // Phones hide the primary button (the floating + adds), so Actions is the
    // only one, and the page header may put it beside the title.
    expect(container.querySelector("[data-lone-button]")).not.toBeNull();
  });

  it("keeps Import and Export in the Actions menu, unchanged", async () => {
    const { props } = renderHeader();
    await userEvent.click(screen.getByRole("button", { name: "Actions" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Import CSV" }),
    );
    expect(props.onImportClick).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Actions" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Export CSV" }),
    );
    expect(props.onExportClick).toHaveBeenCalledTimes(1);
  });

  it("offers the transfer repair only when there is something to repair", async () => {
    const first = renderHeader();
    await userEvent.click(screen.getByRole("button", { name: /actions/i }));
    expect(screen.getByText("Check older transfers")).toBeInTheDocument();
    first.unmount();

    renderHeader({ onCheckTransfers: undefined });
    await userEvent.click(screen.getByRole("button", { name: /actions/i }));
    expect(screen.queryByText("Check older transfers")).not.toBeInTheDocument();
  });
});
