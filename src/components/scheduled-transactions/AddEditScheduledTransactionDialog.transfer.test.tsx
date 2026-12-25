import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AddEditScheduledTransactionDialog } from "./AddEditScheduledTransactionDialog";
import type { ScheduledTransaction } from "@/types/dataProvider";

/* "Transfer between my accounts" for a payee named like an account. */

const account = (id: string, name: string) => ({
  id,
  name,
  is_account: true,
  created_at: "2026-01-01T00:00:00.000Z",
  account_id: id,
  currency: "EUR",
  starting_balance: 0,
  remarks: null,
});

const accounts = [account("a1", "Checking"), account("a2", "Broker")];
const allPayees = [
  { value: "Checking", label: "Checking", isAccount: true },
  { value: "Broker", label: "Broker", isAccount: true },
  { value: "Landlord", label: "Landlord", isAccount: false },
];

const schedule = (over: Partial<ScheduledTransaction> = {}) =>
  ({
    id: "s1",
    user_id: "home",
    account: "Checking",
    vendor: "Broker",
    category: "Investments",
    sub_category: null,
    amount: -2000,
    currency: "EUR",
    date: "2030-01-15T12:00:00.000Z",
    frequency: "1m",
    end_date: null,
    remarks: null,
    created_at: "2026-01-01T00:00:00.000Z",
    ...over,
  }) as ScheduledTransaction;

const open = (transaction: ScheduledTransaction | null) => {
  const onSubmit = vi.fn();
  render(
    <AddEditScheduledTransactionDialog
      isOpen
      onOpenChange={() => {}}
      transaction={transaction}
      onSubmit={onSubmit}
      isSubmitting={false}
      accounts={accounts as never}
      allPayees={allPayees}
      categories={[{ id: "c1", name: "Investments" }] as never}
      subCategories={[]}
      transactions={[]}
      isLoading={false}
    />,
  );
  return onSubmit;
};

const switchLabel = /Transfer between my accounts/;

describe("Transfer between my accounts, on a schedule", () => {
  beforeEach(() => {
    // The switch measures itself; jsdom has no ResizeObserver.
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    Element.prototype.scrollIntoView ??= () => {};
  });

  it("is not offered for a schedule that is already a linked transfer", async () => {
    open(schedule({ transfer_id: "t1", category: "Transfer" }));
    await screen.findByText("Edit scheduled transaction");
    expect(screen.queryByText(switchLabel)).not.toBeInTheDocument();
  });

  it("is on for a payee named like an account, until it is turned off", async () => {
    open(schedule({ category: "Transfer" }));
    const toggle = await screen.findByRole("switch", { name: switchLabel });
    expect(toggle).toBeChecked();
  });

  it("starts off for a schedule saved as a normal payment, and keeps its category", async () => {
    const onSubmit = open(schedule({ single_sided: true }));
    const toggle = await screen.findByRole("switch", { name: switchLabel });
    expect(toggle).not.toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: /save|update/i }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      vendor: "Broker",
      category: "Investments",
      single_sided: true,
    });
  });

  it("is not offered for an ordinary payee", async () => {
    open(schedule({ vendor: "Landlord" }));
    await screen.findByText("Edit scheduled transaction");
    expect(screen.queryByText(switchLabel)).not.toBeInTheDocument();
  });
});
