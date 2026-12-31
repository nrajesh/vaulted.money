import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { resetAmountPreferencesCache } from "@/hooks/useAmountPreferences";
import { formatCurrency } from "@/lib/utils";
import { AmountEntryCard } from "./AmountEntryCard";

const result = (did: string) =>
  screen.getByText(did).nextElementSibling?.textContent;

describe("Settings, Typing amounts", () => {
  beforeEach(() => {
    localStorage.clear();
    resetAmountPreferencesCache();
  });

  const open = (currency: string) => {
    localStorage.setItem("selectedCurrency", currency);
    render(
      <CurrencyProvider>
        <AmountEntryCard />
      </CurrencyProvider>,
    );
  };

  it("starts off, and its examples show what the switch changes", () => {
    open("EUR");
    const fill = screen.getByRole("switch", {
      name: "Fill in the decimals for me",
    });
    expect(fill).not.toBeChecked();
    expect(result("Type 1234")).toBe("€1,234.00");
    fireEvent.click(fill);
    expect(result("Type 5")).toBe("€0.05");
    expect(result("Type 1234")).toBe("€12.34");
    expect(result("Paste 1,234.50")).toBe("€1,234.50");
    expect(JSON.parse(localStorage.getItem("vm.amountPreferences")!)).toEqual({
      fillDecimals: true,
      decimals: null,
    });
  });

  it("gives yen no decimals", () => {
    open("JPY");
    fireEvent.click(screen.getByRole("switch"));
    expect(result("Type 1234")).toBe("¥1,234");
  });
});

describe("shown amounts", () => {
  it("have the decimals their currency needs", () => {
    expect(formatCurrency(1234, "JPY")).toBe("¥1,234");
    expect(formatCurrency(1.234, "KWD")).toMatch(/1\.234$/);
    expect(formatCurrency(1.2, "USD")).toBe("$1.20");
    expect(formatCurrency(-0.4, "JPY")).toBe("¥0");
  });
});
