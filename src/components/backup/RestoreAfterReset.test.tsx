import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { db } from "@/lib/dexieDB";
import { LocalDataProvider } from "@/providers/LocalDataProvider";
import { makeSafetyBackup } from "@/utils/safetyBackup";
import RestoreAfterReset from "./RestoreAfterReset";

const provider = new LocalDataProvider();
vi.mock("@/context/DataProviderContext", () => ({
  useDataProvider: () => provider,
}));
vi.mock("@/utils/toast", () => ({ showSuccess: vi.fn(), showError: vi.fn() }));

const open = (onRestored = vi.fn()) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RestoreAfterReset onRestored={onRestored} />
    </QueryClientProvider>,
  );
  return onRestored;
};

beforeEach(async () => {
  vi.stubGlobal("__APP_VERSION__", "test");
  await db.open();
  await Promise.all(db.tables.map((table) => table.clear()));
});

describe("Restore after a reset", () => {
  it("brings back the ledgers that were reset", async () => {
    await provider.addLedger({ name: "Family", currency: "EUR", icon: "home" });
    await makeSafetyBackup(provider, { reason: "reset" });
    await provider.clearAllData({ keepSafetyBackups: true });

    const onRestored = open();
    await userEvent.click(
      await screen.findByRole("button", { name: "Restore what you had" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Restore" }),
    );
    await waitFor(() => expect(onRestored).toHaveBeenCalled());
    expect((await provider.getLedgers()).map((l) => l.name)).toEqual([
      "Family",
    ]);
  });

  it("stays out of the way without a reset copy", async () => {
    await makeSafetyBackup(provider, { reason: "csv_import" });
    open();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole("button")).toBeNull();
  });
});
