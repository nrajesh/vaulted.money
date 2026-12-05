import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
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

    expect(screen.getByText("Browser Not Supported")).toBeInTheDocument();
    expect(screen.queryByText("Create Scheduled Backup")).toBeNull();
    // Nothing on the page is faded: a faded block drops text below 4.5:1.
    expect(document.querySelector(".opacity-60")).toBeNull();
  });

  it("shows the setup form where the browser can write to a folder", () => {
    (window as unknown as Record<string, unknown>).showDirectoryPicker =
      () => {};
    render(<ScheduledBackups />);

    expect(screen.queryByText("Browser Not Supported")).toBeNull();
    expect(screen.getByText("Create Scheduled Backup")).toBeInTheDocument();
  });
});
