import { beforeAll, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountCsvMappingDialog from "./AccountCsvMappingDialog";
import type { PendingAccountCsv } from "@/hooks/usePayeeManagement";

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    formatCurrency: (amount: number, code?: string) =>
      `${code ?? ""} ${amount}`,
  }),
}));

const pending: PendingAccountCsv = {
  fileName: "accounts.csv",
  headers: ["Title", "Kind", "Group Name", "Ccy", "Opening", "Memo"],
  rows: [
    {
      Title: "ABN Savings",
      Kind: "",
      "Group Name": "Savings",
      Ccy: "EUR",
      Opening: "1.300,00",
      Memo: "",
    },
    {
      Title: "Card",
      Kind: "Credit Card",
      "Group Name": "Primary",
      Ccy: "EUR",
      Opening: "-111,97",
      Memo: "",
    },
    {
      Title: "",
      Kind: "",
      "Group Name": "",
      Ccy: "",
      Opening: "Total",
      Memo: "",
    },
  ],
};

describe("AccountCsvMappingDialog", () => {
  // jsdom lacks what the Radix dropdown calls when it opens.
  beforeAll(() => {
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => {};
  });

  it("suggests columns by name and previews the accounts", () => {
    render(
      <AccountCsvMappingDialog
        pending={pending}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("combobox", { name: "Account name" }),
    ).toHaveTextContent("Title");
    expect(screen.getByRole("combobox", { name: "Group" })).toHaveTextContent(
      "Group Name",
    );
    // "Opening" is not a known name, so the balance waits to be chosen.
    expect(
      screen.getByRole("combobox", { name: "Starting balance" }),
    ).toHaveTextContent("Not in this file");
    expect(
      screen.getByText("2 accounts will be added.", { exact: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("1 row has no name and will be skipped.", {
        exact: false,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Savings · EUR$/)).toBeInTheDocument();
  });

  it("sends the chosen columns and the amount format", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <AccountCsvMappingDialog
        pending={pending}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );
    await user.click(
      screen.getByRole("combobox", { name: "Starting balance" }),
    );
    await user.click(screen.getByRole("option", { name: "Opening" }));
    await user.click(screen.getByRole("combobox", { name: "Account type" }));
    await user.click(screen.getByRole("option", { name: "Kind" }));
    expect(screen.getByText("EUR 1300")).toBeInTheDocument();
    expect(screen.getByText("EUR -111.97")).toBeInTheDocument();
    expect(screen.getByText(/^Credit card · EUR$/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Import 2 accounts" }));
    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Title",
        startingBalance: "Opening",
        type: "Kind",
        group: "Group Name",
      }),
      undefined,
    );
  });

  it("cannot import without a name column", async () => {
    const user = userEvent.setup();
    render(
      <AccountCsvMappingDialog
        pending={pending}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("combobox", { name: "Account name" }));
    await user.click(screen.getByRole("option", { name: "Not in this file" }));
    expect(
      screen.getByText("Choose the column with the account name."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Import/ })).toBeDisabled();
  });
});
