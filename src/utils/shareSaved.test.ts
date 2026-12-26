import { describe, expect, it, vi } from "vitest";
import { Share } from "@capacitor/share";
import { offerToShare } from "./shareSaved";

vi.mock("@capacitor/share", () => ({ Share: { share: vi.fn() } }));

describe("offerToShare", () => {
  it("shares the saved file and treats a closed sheet as fine", async () => {
    vi.mocked(Share.share).mockRejectedValue(new Error("Share canceled"));
    await expect(offerToShare("file:///a.csv")).resolves.toBeUndefined();
    expect(Share.share).toHaveBeenCalledWith({ files: ["file:///a.csv"] });
  });
});
