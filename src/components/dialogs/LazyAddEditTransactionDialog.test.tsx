import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const showError = vi.hoisted(() => vi.fn());
vi.mock("@/utils/toast", () => ({ showError }));

const DIALOG = "@/components/dialogs/AddEditTransactionDialog";
const loadLazyDialog = async () =>
  (await import("./LazyAddEditTransactionDialog")).default;

describe("LazyAddEditTransactionDialog", () => {
  beforeEach(() => {
    vi.resetModules();
    showError.mockClear();
  });

  it("shows the form when opened and keeps it mounted when closed", async () => {
    vi.doMock(DIALOG, () => ({
      default: ({ isOpen }: { isOpen: boolean }) => (
        <p>{isOpen ? "form open" : "form closed"}</p>
      ),
    }));
    const Dialog = await loadLazyDialog();
    const { container, rerender } = render(
      <Dialog isOpen={false} onOpenChange={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<Dialog isOpen onOpenChange={() => {}} />);
    expect(await screen.findByText("form open")).toBeInTheDocument();

    rerender(<Dialog isOpen={false} onOpenChange={() => {}} />);
    expect(screen.getByText("form closed")).toBeInTheDocument();
  });

  it("says so, and closes, when the form cannot be fetched", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.doMock(DIALOG, () => {
      throw new Error("offline");
    });
    const Dialog = await loadLazyDialog();
    const onOpenChange = vi.fn();
    render(<Dialog isOpen onOpenChange={onOpenChange} />);
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(showError).toHaveBeenCalledWith(
      "This could not be opened. Reload the app and try again.",
    );
  });
});
