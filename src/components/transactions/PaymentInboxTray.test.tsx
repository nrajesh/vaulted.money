import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PaymentInboxTray } from "./PaymentInboxTray";

const payments = [
  {
    id: "1",
    amount: "€ 12,50",
    payee: "Corner Bakery",
    card: "Visa 1234",
    date: "2026-03-04T10:00:00Z",
  },
];

describe("PaymentInboxTray", () => {
  it("shows nothing when nothing is waiting", () => {
    const { container } = render(
      <PaymentInboxTray
        payments={[]}
        onReview={vi.fn()}
        onDiscard={vi.fn()}
        onSplit={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("opens a payment for review", () => {
    const onReview = vi.fn();
    render(
      <PaymentInboxTray
        payments={payments}
        onReview={onReview}
        onDiscard={vi.fn()}
        onSplit={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /review/i }));
    expect(onReview).toHaveBeenCalledWith(payments[0]);
  });

  it("asks before discarding", () => {
    const onDiscard = vi.fn();
    render(
      <PaymentInboxTray
        payments={payments}
        onReview={vi.fn()}
        onDiscard={onDiscard}
        onSplit={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /discard/i }));
    expect(onDiscard).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^discard$/i }));
    expect(onDiscard).toHaveBeenCalledWith("1");
  });

  const two = [...payments, { ...payments[0], id: "2", income: true }];

  it("discards everything at once, after asking", () => {
    const onDiscard = vi.fn();
    render(
      <PaymentInboxTray
        payments={two}
        onReview={vi.fn()}
        onDiscard={onDiscard}
        onSplit={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /discard all/i }));
    expect(onDiscard).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^discard all$/i }));
    expect(onDiscard.mock.calls).toEqual([["1"], ["2"]]);
  });

  it("marks money received", () => {
    render(
      <PaymentInboxTray
        payments={two}
        onReview={vi.fn()}
        onDiscard={vi.fn()}
        onSplit={vi.fn()}
      />,
    );
    expect(screen.getAllByText("Income")).toHaveLength(1);
  });

  it("shows amounts the way the app writes money", () => {
    render(
      <PaymentInboxTray
        payments={[{ ...payments[0], amount: "€ 1234,5" }]}
        onReview={vi.fn()}
        onDiscard={vi.fn()}
        onSplit={vi.fn()}
      />,
    );
    expect(screen.getByText("1,234.50")).toBeInTheDocument();
  });

  it("lets two real payments that were taken for one be shown apart", () => {
    const onSplit = vi.fn();
    const repeated = { ...payments[0], repeats: ["2"] };
    render(
      <PaymentInboxTray
        payments={[repeated]}
        onReview={vi.fn()}
        onDiscard={vi.fn()}
        onSplit={onSplit}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "I paid 2 times" }));
    expect(onSplit).toHaveBeenCalledWith(repeated);
  });
});
