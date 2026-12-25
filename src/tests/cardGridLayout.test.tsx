import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  EntityCardGrid,
  type ColumnDefinition,
} from "@/components/management/EntityCardGrid";
import DonationPage from "@/pages/DonationPage";
import { ConsolidatedMetricsCard } from "@/components/dashboard/ConsolidatedMetricsCard";

/*
 * Batch 4 of the UI audit: card grids. Grouped lists flow in columns, cards
 * have no card around them, small controls get the shared 44px hit area, and
 * the Support page lists the stores in one short list.
 */

vi.mock("@/utils/haptics", () => ({
  lightHaptic: vi.fn(() => Promise.resolve()),
}));

type Row = { id: string; name: string; type: string };

const rows: Row[] = [
  { id: "a", name: "Joint Checking", type: "Checking" },
  { id: "b", name: "Everyday", type: "Checking" },
  { id: "c", name: "Rewards", type: "Credit Card" },
];

const columns: ColumnDefinition<Row>[] = [
  { header: "Name", accessor: "name" },
  { header: "Type", accessor: "type" },
];

function renderGrid(groupBy?: keyof Row, uniformRows?: boolean) {
  return render(
    <TooltipProvider>
      <EntityCardGrid<Row>
        data={rows}
        columns={columns}
        isLoading={false}
        selectedRows={[]}
        handleRowSelect={vi.fn()}
        handleEditClick={vi.fn()}
        handleDeleteClick={vi.fn()}
        isEditing={() => false}
        isUpdating={false}
        groupBy={groupBy}
        uniformRows={uniformRows}
      />
    </TooltipProvider>,
  );
}

describe("EntityCardGrid layout", () => {
  it("flows groups in columns, keeping each group and each card whole", () => {
    const { container } = renderGrid("type");
    const columnsBox = container.querySelector(".md\\:columns-2");
    expect(columnsBox).not.toBeNull();
    const sections = columnsBox!.querySelectorAll("section");
    expect(sections).toHaveLength(2);
    sections.forEach((section) =>
      expect(section).toHaveClass("break-inside-avoid"),
    );
    // One list per group, not a two-column grid per group.
    expect(container.querySelector("ul.grid")).toBeNull();
    container
      .querySelectorAll("li")
      .forEach((li) => expect(li).toHaveClass("break-inside-avoid"));
  });

  it("keeps the plain grid when there are no groups", () => {
    const { container } = renderGrid();
    expect(container.querySelector("ul.grid")).not.toBeNull();
    expect(container.querySelector(".md\\:columns-2")).toBeNull();
  });

  it("cuts long names to one line when rows are uniform", () => {
    const { container } = renderGrid("type", true);
    const names = container.querySelectorAll("[data-card-title]");
    expect(names).toHaveLength(3);
    names.forEach((name) => expect(name).toHaveClass("truncate"));
  });

  it("gives every select checkbox the 44px hit area", () => {
    renderGrid("type");
    const boxes = screen.getAllByRole("checkbox", { name: /^Select / });
    expect(boxes).toHaveLength(3);
    boxes.forEach((box) => expect(box).toHaveClass("touch-target"));
  });
});

describe("Support the project stores", () => {
  it("lists the three app stores and Polar in one list", () => {
    render(
      <MemoryRouter>
        <DonationPage />
      </MemoryRouter>,
    );
    const list = screen.getByText("Apple App Store").closest("ul")!;
    expect(list.querySelectorAll(":scope > li")).toHaveLength(4);
    expect(screen.queryByText("Coming soon")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Get it on Microsoft Store" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Get it on Polar" })).toBeVisible();
  });
});

describe("Overview period heading", () => {
  it("shows only the month, not a second 'Overview'", () => {
    render(<ConsolidatedMetricsCard netWorth="€1" income="€2" expenses="€3" />);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.textContent).not.toMatch(/overview/i);
    // Starts with a capital, whatever the language writes months in.
    expect(heading.textContent!.charAt(0)).toBe(
      heading.textContent!.charAt(0).toUpperCase(),
    );
  });
});
