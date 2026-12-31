import type React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import EntityManagementPage from "./EntityManagementPage";

type Row = { id: string; name: string };

const page = (
  selectedRows: string[],
  selectionActions?: React.ReactNode,
  more: Partial<React.ComponentProps<typeof EntityManagementPage<Row>>> = {},
) => (
  <MemoryRouter>
    <TooltipProvider>
      <EntityManagementPage<Row>
        title="Payees"
        entityName="Payee"
        entityNamePlural="Payees"
        data={[{ id: "1", name: "Albert Heijn" }]}
        isLoading={false}
        columns={[]}
        searchTerm=""
        setSearchTerm={vi.fn()}
        currentPage={1}
        setCurrentPage={vi.fn()}
        itemsPerPage={10}
        selectedRows={selectedRows}
        isImporting={false}
        fileInputRef={{ current: null }}
        isLoadingMutation={false}
        handleAddClick={vi.fn()}
        handleEditClick={vi.fn()}
        handleDeleteClick={vi.fn()}
        confirmDelete={vi.fn()}
        handleBulkDeleteClick={vi.fn()}
        handleSelectAll={vi.fn()}
        handleRowSelect={vi.fn()}
        handleImportClick={vi.fn()}
        handleFileChange={vi.fn()}
        handleExportClick={vi.fn()}
        isConfirmOpen={false}
        setIsConfirmOpen={vi.fn()}
        isDialogOpen={false}
        setIsDialogOpen={vi.fn()}
        selectedEntity={null}
        TableComponent={() => <div />}
        selectionActions={selectionActions}
        {...more}
      />
    </TooltipProvider>
  </MemoryRouter>
);

const renderPage = (...given: Parameters<typeof page>) =>
  render(page(...given));

// The bar is the element that carries the "N selected" text's toolbar class.
const selectionBar = () =>
  screen.getByText(/\d+ selected/).closest(".app-table-toolbar");

describe("EntityManagementPage selection bar", () => {
  it("is hidden at every screen size while nothing is selected", () => {
    renderPage([]);
    const bar = selectionBar();
    expect(bar).toHaveClass("hidden");
    // No breakpoint brings the empty bar back (it showed on tablets).
    expect(bar?.className).not.toMatch(/\b(sm|md|lg|xl):block\b/);
  });

  it("appears once something is selected", () => {
    renderPage(["1"]);
    expect(selectionBar()).not.toHaveClass("hidden");
  });

  it("renders extra selection actions before Delete, both with a phone-sized hit area", () => {
    renderPage(
      ["1"],
      <button type="button" className="touch-target">
        Edit selected
      </button>,
    );
    const edit = screen.getByRole("button", { name: "Edit selected" });
    const remove = screen.getByRole("button", { name: /delete selected/i });
    expect(edit.compareDocumentPosition(remove)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    // .touch-target gives icon-only phone buttons a 48px tap area.
    expect(remove).toHaveClass("touch-target");
  });
});

/* Scrolling on a phone kept catching the drag handles. */
describe("EntityManagementPage rearranging", () => {
  afterEach(() => vi.unstubAllGlobals());
  const touch = (matches: boolean) =>
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: matches && query.includes("coarse"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  const accounts = {
    onReorder: vi.fn(),
    disablePagination: true,
    TableComponent: undefined,
  };
  const handles = () => document.querySelectorAll("[data-drag-handle]").length;
  const rearrange = () => screen.queryByRole("button", { name: "Rearrange" });

  it("shows the handles on a touch screen only between Rearrange and Done", () => {
    touch(true);
    renderPage([], undefined, accounts);
    expect(handles()).toBe(0);
    fireEvent.click(rearrange()!);
    expect(handles()).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(handles()).toBe(0);
  });

  it("gives way to the selection bar", () => {
    touch(true);
    renderPage(["1"], undefined, accounts);
    expect(rearrange()).toBeNull();
  });

  it("is over once something is selected, also after clearing it", () => {
    touch(true);
    const { rerender } = renderPage([], undefined, accounts);
    fireEvent.click(rearrange()!);
    expect(handles()).toBe(1);
    rerender(page(["1"], undefined, accounts));
    expect(handles()).toBe(0);
    rerender(page([], undefined, accounts));
    expect(handles()).toBe(0);
    expect(rearrange()).not.toBeNull();
  });

  it("keeps the handles for a mouse, and asks nothing on other lists", () => {
    touch(false);
    const { unmount } = renderPage([], undefined, accounts);
    expect(handles()).toBe(1);
    expect(rearrange()).toBeNull();
    unmount();
    touch(true);
    renderPage([]);
    expect(rearrange()).toBeNull();
  });
});
