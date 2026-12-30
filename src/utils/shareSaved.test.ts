import { describe, expect, it, vi } from "vitest";
import { Share } from "@capacitor/share";
import { offerToShare, shareAndSayWhere } from "./shareSaved";
import { showSuccess } from "@/utils/toast";

vi.mock("@capacitor/share", () => ({ Share: { share: vi.fn() } }));
vi.mock("@/utils/toast", () => ({ showSuccess: vi.fn() }));

describe("offerToShare", () => {
  it("shares the saved file and treats a closed sheet as fine", async () => {
    vi.mocked(Share.share).mockRejectedValue(new Error("Share canceled"));
    await expect(offerToShare("file:///a.csv")).resolves.toBeUndefined();
    expect(Share.share).toHaveBeenCalledWith({ files: ["file:///a.csv"] });
  });
});

describe("shareAndSayWhere", () => {
  it("says where the file is only once the share sheet has closed", async () => {
    let close = () => {};
    vi.mocked(Share.share).mockReturnValue(
      new Promise((resolve) => (close = () => resolve({}))),
    );
    const done = shareAndSayWhere("file:///b.zip", "Saved in Files", "Saved.");
    await Promise.resolve();
    expect(showSuccess).not.toHaveBeenCalled();
    close();
    await done;
    expect(showSuccess).toHaveBeenCalledExactlyOnceWith(
      "Saved.",
      expect.objectContaining({ description: "Saved in Files" }),
    );
  });
});
