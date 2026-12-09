import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import ScheduledBackups from "./ScheduledBackups";

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => ({
    getBackupConfigs: vi.fn().mockResolvedValue([]),
  }),
}));

describe("ScheduledBackups without folder access", () => {
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).showDirectoryPicker;
  });

  it("says why and hides the setup form instead of fading it", () => {
    render(<ScheduledBackups />);

    expect(screen.getByText("Browser not supported")).toBeInTheDocument();
    expect(screen.queryByText("Create scheduled backup")).toBeNull();
    // Nothing on the page is faded: a faded block drops text below 4.5:1.
    expect(document.querySelector(".opacity-60")).toBeNull();
  });

  it("shows the setup form where the browser can write to a folder", () => {
    (window as unknown as Record<string, unknown>).showDirectoryPicker =
      () => {};
    render(<ScheduledBackups />);

    expect(screen.queryByText("Browser not supported")).toBeNull();
    expect(screen.getByText("Create scheduled backup")).toBeInTheDocument();
  });
});

describe("ScheduledBackups with nothing scheduled (F23)", () => {
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).showDirectoryPicker;
  });

  it("says so in one line inside the create card, with no card of its own", () => {
    (window as unknown as Record<string, unknown>).showDirectoryPicker =
      () => {};
    render(<ScheduledBackups />);

    expect(
      screen.queryByRole("heading", { name: "Active schedules" }),
    ).toBeNull();
    const card = screen
      .getByRole("heading", { name: "Create scheduled backup" })
      .closest(".rounded-lg") as HTMLElement;
    expect(within(card).getByText("No active backups.")).toBeInTheDocument();
    // On the same row as the button that starts one.
    const start = within(card).getByRole("button", {
      name: /Start scheduled backup/,
    });
    expect(start.parentElement).toContainElement(
      within(card).getByText("No active backups."),
    );
  });

  it("puts the password beside frequency and folder from 768px", () => {
    (window as unknown as Record<string, unknown>).showDirectoryPicker =
      () => {};
    render(<ScheduledBackups />);

    const fields = [
      screen.getByLabelText("Frequency"),
      screen.getByLabelText("Backup password"),
    ].map((input) => input.closest(".grid"));
    expect(fields[0]).toBe(fields[1]);
    expect(fields[0]?.className).toContain("md:grid-cols-3");
    // The password is still described by the always-encrypted note.
    expect(screen.getByLabelText("Backup password")).toHaveAttribute(
      "aria-describedby",
      "password-hint",
    );
    expect(document.getElementById("password-hint")).toHaveTextContent(
      /always encrypted/i,
    );
  });

  it("keeps the card (and its empty line) where scheduling is not possible", () => {
    render(<ScheduledBackups />);

    expect(
      screen.getByRole("heading", { name: "Active schedules" }),
    ).toBeInTheDocument();
    expect(screen.getByText("No active backups.")).toBeInTheDocument();
  });
});
