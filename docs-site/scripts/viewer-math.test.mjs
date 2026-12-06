import { describe, expect, it } from "vitest";
import { fit, zoomAt } from "../src/scripts/viewer-math.mjs";

describe("diagram viewer arithmetic", () => {
  it("fits a wide diagram to the stage width, centred", () => {
    const view = fit(2000, 500, 1000, 800, 1);
    expect(view.scale).toBe(0.5);
    expect(view.tx).toBe(0);
    expect(view.ty).toBe((800 - 250) / 2);
  });

  it("zooms about the pointer, so the point under it stays put", () => {
    const before = { scale: 1, tx: 0, ty: 0 };
    const after = zoomAt(before, 2, 100, 50);
    // Content point (100, 50) shows at p * scale + t: still (100, 50).
    expect(100 * after.scale + after.tx).toBe(100);
    expect(50 * after.scale + after.ty).toBe(50);
  });

  it("keeps zoom between 0.2x and 8x", () => {
    expect(zoomAt({ scale: 1, tx: 0, ty: 0 }, 100, 0, 0).scale).toBe(8);
    expect(zoomAt({ scale: 1, tx: 0, ty: 0 }, 0.001, 0, 0).scale).toBe(0.2);
  });
});
