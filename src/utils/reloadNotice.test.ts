import { beforeEach, describe, expect, it, vi } from "vitest";
import { keepNoticesForReload, showKeptNotices } from "./reloadNotice";
import { showSuccess } from "./toast";

vi.mock("./toast", () => ({ showSuccess: vi.fn() }));

describe("notices kept across a reload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it("shows each once", () => {
    keepNoticesForReload(["Imported", "Tidied"]);

    showKeptNotices();
    showKeptNotices();

    expect(vi.mocked(showSuccess).mock.calls).toEqual([
      ["Imported"],
      ["Tidied"],
    ]);
  });
});
