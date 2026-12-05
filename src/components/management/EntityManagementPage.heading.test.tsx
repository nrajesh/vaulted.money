import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import EntityManagementPage from "./EntityManagementPage";

type Row = { id: string; name: string };

const renderPage = (searchPlaceholder?: string) =>
  render(
    <MemoryRouter>
      <EntityManagementPage<Row>
        title="Categories"
        entityName="Category"
        entityNamePlural="Categories"
        searchPlaceholder={searchPlaceholder}
        data={[{ id: "1", name: "Groceries" }]}
        isLoading={false}
        columns={[]}
        searchTerm=""
        setSearchTerm={vi.fn()}
        currentPage={1}
        setCurrentPage={vi.fn()}
        itemsPerPage={10}
        selectedRows={[]}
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
      />
    </MemoryRouter>,
  );

describe("EntityManagementPage wording and headings", () => {
  it("titles the page with the one h1, not an h2", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "Categories" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("says what the page searches, using the placeholder it is given", () => {
    renderPage("Search categories");
    expect(screen.getByPlaceholderText("Search categories")).toBeVisible();
  });

  it("falls back to a plain name search", () => {
    renderPage();
    expect(screen.getByPlaceholderText("Search by name...")).toBeVisible();
  });
});
