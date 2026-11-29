import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it, beforeEach, vi } from "vitest";
import { LedgerProvider, useLedger } from "./LedgerContext";

const mockSetCurrency = vi.fn();
const mockNavigateAppPath = vi.fn();

const testLedger = {
  id: "ledger-1",
  name: "Household",
  currency: "EUR",
  icon: "wallet",
  short_name: "Home",
  created_at: "2026-01-01T00:00:00.000Z",
  last_accessed: "2026-01-01T00:00:00.000Z",
};

let resolveUpdateLedger: (() => void) | null = null;

const mockDataProvider = {
  getLedgers: vi.fn().mockResolvedValue([testLedger]),
  updateLedger: vi.fn(
    () =>
      new Promise<void>((resolve) => {
        resolveUpdateLedger = resolve;
      }),
  ),
  addLedger: vi.fn(),
  deleteLedger: vi.fn(),
};

vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => mockDataProvider,
}));

vi.mock("@/contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    setCurrency: mockSetCurrency,
  }),
}));

vi.mock("@/utils/navigation", () => ({
  navigateAppPath: (path: string) => mockNavigateAppPath(path),
}));

const TestConsumer = () => {
  const { activeLedger, isLoading, switchLedger, logout } = useLedger();

  return (
    <>
      <div data-testid="active-ledger">
        {activeLedger ? activeLedger.id : "none"}
      </div>
      <div data-testid="loading-state">{isLoading ? "loading" : "idle"}</div>
      <button onClick={() => switchLedger(testLedger.id, testLedger)}>
        switch
      </button>
      <button onClick={logout}>logout</button>
    </>
  );
};

describe("LedgerProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDataProvider.getLedgers.mockResolvedValue([testLedger]);
    mockDataProvider.updateLedger.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveUpdateLedger = resolve;
        }),
    );
    resolveUpdateLedger = null;
    localStorage.clear();
  });

  it("keeps isLoading true while a ledger switch is in flight", async () => {
    render(
      <LedgerProvider>
        <TestConsumer />
      </LedgerProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading-state")).toHaveTextContent("idle");
    });

    fireEvent.click(screen.getByText("switch"));

    await waitFor(() => {
      expect(screen.getByTestId("loading-state")).toHaveTextContent("loading");
    });

    expect(localStorage.getItem("activeLedgerId")).toBe(testLedger.id);
    expect(mockDataProvider.updateLedger).toHaveBeenCalledWith(
      expect.objectContaining({
        id: testLedger.id,
        last_accessed: expect.any(String),
      }),
    );

    await act(async () => {
      resolveUpdateLedger?.();
    });

    await waitFor(() => {
      expect(screen.getByTestId("loading-state")).toHaveTextContent("idle");
    });

    expect(mockSetCurrency).toHaveBeenCalledWith("EUR");
    expect(localStorage.getItem("selectedCurrency")).toBe("EUR");
    expect(mockNavigateAppPath).toHaveBeenCalledWith("/dashboard");
  });

  it("clears the in-memory active ledger during logout", async () => {
    render(
      <LedgerProvider>
        <TestConsumer />
      </LedgerProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading-state")).toHaveTextContent("idle");
    });

    fireEvent.click(screen.getByText("logout"));

    expect(screen.getByTestId("active-ledger")).toHaveTextContent("none");
    expect(localStorage.getItem("activeLedgerId")).toBeNull();
    expect(localStorage.getItem("userLoggedOut")).toBe("true");
    expect(mockNavigateAppPath).toHaveBeenCalledWith("/ledgers");
  });

  it("keeps logout authoritative when a ledger switch is still resolving", async () => {
    render(
      <LedgerProvider>
        <TestConsumer />
      </LedgerProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading-state")).toHaveTextContent("idle");
    });

    fireEvent.click(screen.getByText("switch"));

    await waitFor(() => {
      expect(screen.getByTestId("loading-state")).toHaveTextContent("loading");
    });

    fireEvent.click(screen.getByText("logout"));

    expect(screen.getByTestId("active-ledger")).toHaveTextContent("none");
    expect(localStorage.getItem("activeLedgerId")).toBeNull();
    expect(localStorage.getItem("userLoggedOut")).toBe("true");

    mockNavigateAppPath.mockClear();

    await act(async () => {
      resolveUpdateLedger?.();
    });

    await waitFor(() => {
      expect(screen.getByTestId("loading-state")).toHaveTextContent("idle");
    });

    expect(screen.getByTestId("active-ledger")).toHaveTextContent("none");
    expect(mockNavigateAppPath).not.toHaveBeenCalledWith("/dashboard");
  });

  it("lists a ledger created in the app without a page reload", async () => {
    // Desktop and phone apps change only the route when leaving a ledger, so
    // the list in memory is what the ledgers screen shows next.
    const created = { ...testLedger, id: "ledger-2", name: "Holiday" };
    mockDataProvider.updateLedger.mockResolvedValue(undefined);
    mockDataProvider.addLedger.mockImplementation(async () => {
      mockDataProvider.getLedgers.mockResolvedValue([testLedger, created]);
      return created;
    });

    const CreateConsumer = () => {
      const { ledgers, createLedger } = useLedger();
      return (
        <>
          <div data-testid="names">{ledgers.map((l) => l.name).join(",")}</div>
          <button onClick={() => createLedger("Holiday", "EUR")}>create</button>
        </>
      );
    };

    render(
      <LedgerProvider>
        <CreateConsumer />
      </LedgerProvider>,
    );
    await waitFor(() => {
      expect(screen.getByTestId("names")).toHaveTextContent("Household");
    });

    fireEvent.click(screen.getByText("create"));

    await waitFor(() => {
      expect(screen.getByTestId("names")).toHaveTextContent(
        "Household,Holiday",
      );
    });
  });
});
