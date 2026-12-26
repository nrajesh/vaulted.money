import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  DropdownMenu,
  DropdownMenuContent,
} from "@/components/ui/dropdown-menu";
import { SyncNowItem } from "./SyncNowItem";

const sync = vi.hoisted(() => ({
  status: { state: "off" } as { state: string; lastSyncedAt?: number | null },
  syncNow: vi.fn(),
}));
vi.mock("@/utils/continuitySync", () => ({
  continuitySync: {
    subscribe: () => () => {},
    getStatus: () => sync.status,
    syncNow: sync.syncNow,
  },
}));

const show = () =>
  render(
    <DropdownMenu open>
      <DropdownMenuContent>
        <SyncNowItem />
      </DropdownMenuContent>
    </DropdownMenu>,
  );

describe("Sync now", () => {
  it("is not offered while sync is off", () => {
    sync.status = { state: "off" };
    show();
    expect(screen.queryByText("Sync now")).toBeNull();
  });

  it("syncs when picked", () => {
    sync.status = { state: "idle", lastSyncedAt: null };
    show();
    fireEvent.click(screen.getByText("Sync now"));
    expect(sync.syncNow).toHaveBeenCalled();
  });
});
