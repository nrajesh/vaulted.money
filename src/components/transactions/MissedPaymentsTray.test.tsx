import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ScheduledTransaction } from "@/types/dataProvider";
import type { MissedPayment } from "@/utils/missedPayments";
import { MissedPaymentsTray } from "./MissedPaymentsTray";

const { showError } = vi.hoisted(() => ({ showError: vi.fn() }));
vi.mock("@/utils/toast", () => ({ showError }));
vi.mock("@/contexts/CurrencyContext", async () => {
  const { formatCurrency } = await import("@/lib/utils");
  return { useCurrency: () => ({ formatCurrency }) };
});

const missed = (id: string, day: string): MissedPayment => ({
  schedule: {
    id,
    vendor: "Harbour Rentals",
    account: "Checking",
    amount: -950,
    currency: "EUR",
  } as ScheduledTransaction,
  day,
});
const one = [missed("rent", "2026-12-26")];

describe("MissedPaymentsTray", () => {
  const onAnswer = vi.fn(async () => {});
  beforeEach(() => vi.clearAllMocks());

  it("shows nothing when nothing was missed", () => {
    const { container } = render(
      <MissedPaymentsTray payments={[]} onAnswer={onAnswer} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("says what was due, when and from which account, and adds it", async () => {
    render(<MissedPaymentsTray payments={one} onAnswer={onAnswer} />);
    const row = screen.getByRole("listitem");
    expect(row).toHaveTextContent("Harbour Rentals -€950.00");
    expect(row).toHaveTextContent("Due Dec 26, 2026 · Checking");
    fireEvent.click(screen.getByRole("button", { name: /^Add: Harbour/ }));
    expect(onAnswer).toHaveBeenCalledWith(one, true);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /^Add: Harbour/ }),
      ).toBeEnabled(),
    );
  });

  it("names both sides of a transfer, and shows what arrives", () => {
    const schedule = {
      ...one[0].schedule,
      account: "Euro Hub",
      vendor: "Flat Account",
      amount: -120,
      category: "Transfer",
      remarks: "Repairs pot",
      frequency: "1m",
    } as ScheduledTransaction;
    const pair = {
      ...schedule,
      id: "other",
      account: "Flat Account",
      vendor: "Euro Hub",
      amount: 10500.45,
      currency: "INR",
    };
    render(
      <MissedPaymentsTray
        payments={[{ schedule, pair, day: "2026-12-28" }]}
        onAnswer={onAnswer}
      />,
    );
    const row = screen.getByRole("listitem");
    expect(row).toHaveTextContent("To Flat Account -€120.00");
    expect(row).not.toHaveTextContent("Repairs pot");
    const name = screen.getByRole("button", { name: /^To Flat Account/ });
    fireEvent.click(name);
    expect(name).toHaveAttribute("aria-expanded", "true");
    expect(row).toHaveTextContent("Amount received₹10,500.45");
    expect(row).toHaveTextContent("NotesRepairs pot");
    expect(row).toHaveTextContent("RepeatsEvery month");
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("asks before skipping", async () => {
    render(<MissedPaymentsTray payments={one} onAnswer={onAnswer} />);
    fireEvent.click(screen.getByRole("button", { name: /^Skip: Harbour/ }));
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => expect(onAnswer).toHaveBeenCalledWith(one, false));
  });

  it("starts with five and answers all of them at once", async () => {
    const many = Array.from({ length: 7 }, (_, i) =>
      missed("rent", `2026-12-0${i + 1}`),
    );
    render(<MissedPaymentsTray payments={many} onAnswer={onAnswer} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Show all 7" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(7);
    fireEvent.click(screen.getByRole("button", { name: "Add all" }));
    await waitFor(() => expect(onAnswer).toHaveBeenCalledWith(many, true));
  });

  it("says so when it could not be saved", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    onAnswer.mockRejectedValueOnce(new Error("full"));
    render(<MissedPaymentsTray payments={one} onAnswer={onAnswer} />);
    fireEvent.click(screen.getByRole("button", { name: /^Add: Harbour/ }));
    await waitFor(() => expect(showError).toHaveBeenCalled());
  });
});
